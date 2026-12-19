<?php
/**
 * Web Culture Connector: the shared parts: settings, the private data folder, the log, request signing and routing.
 */
defined('_JEXEC') or die;

use Joomla\CMS\Factory;

class WccHttpError extends \Exception
{
	public $status;
	public $wcc;

	public function __construct($status, $code, $message)
	{
		parent::__construct($message);
		$this->status = (int) $status;
		$this->wcc    = (string) $code;
	}
}

class WccCore
{
	const VERSION   = '1.4.0';
	const NS        = '/webculture/v1';
	const MAX_SKEW  = 300;
	const NONCE_TTL = 600;

	private static $params = null;

	public static function db()
	{
		if (method_exists('Joomla\CMS\Factory', 'getContainer'))
		{
			try
			{
				return Factory::getContainer()->get('DatabaseDriver');
			}
			catch (\Exception $e)
			{
				// fall through
			}
		}

		return Factory::getDbo();
	}

	public static function app()
	{
		return Factory::getApplication();
	}

	public static function config($name, $default = null)
	{
		$app = self::app();

		return method_exists($app, 'get') ? $app->get($name, $default) : Factory::getConfig()->get($name, $default);
	}

	/* ---------- settings (the plugin's own params) ---------- */

	public static function params($fresh = false)
	{
		if (self::$params === null || $fresh)
		{
			$db = self::db();
			$db->setQuery('SELECT ' . $db->quoteName('params') . ' FROM ' . $db->quoteName('#__extensions') . ' WHERE ' . self::whereMe($db));
			$p            = json_decode((string) $db->loadResult(), true);
			self::$params = is_array($p) ? $p : array();
			$changed      = false;

			if (empty(self::$params['connection_key']))
			{
				self::$params['connection_key'] = 'wccj_' . bin2hex(random_bytes(32));
				$changed                        = true;
			}

			if (empty(self::$params['data_token']))
			{
				self::$params['data_token'] = bin2hex(random_bytes(12));
				$changed                    = true;
			}

			if ($changed)
			{
				self::saveParams(self::$params);
			}
		}

		return self::$params;
	}

	private static function whereMe($db)
	{
		return $db->quoteName('type') . ' = ' . $db->quote('plugin') . ' AND ' . $db->quoteName('folder') . ' = ' . $db->quote('system') . ' AND ' . $db->quoteName('element') . ' = ' . $db->quote('webculture');
	}

	public static function saveParams($p)
	{
		$db = self::db();
		$db->setQuery('UPDATE ' . $db->quoteName('#__extensions') . ' SET ' . $db->quoteName('params') . ' = ' . $db->quote(json_encode($p)) . ' WHERE ' . self::whereMe($db));
		$db->execute();
		self::$params = $p;
	}

	public static function key()
	{
		$p = self::params();

		return (string) $p['connection_key'];
	}

	/* ---------- private data folder (backups, log, state): hard-to-guess name, closed to the web ---------- */

	public static function dataDir()
	{
		$p   = self::params();
		$dir = JPATH_ROOT . '/administrator/wcc-' . preg_replace('/[^a-f0-9]/', '', (string) $p['data_token']);

		if (!is_dir($dir))
		{
			@mkdir($dir, 0755, true);
			@file_put_contents($dir . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
			@file_put_contents($dir . '/index.html', '<!DOCTYPE html><title></title>');
			@file_put_contents($dir . '/web.config', '<?xml version="1.0"?><configuration><system.webServer><authorization><deny users="*" /></authorization></system.webServer></configuration>');
		}

		return $dir;
	}

	public static function readJson($file, $default = array())
	{
		if (!is_file($file))
		{
			return $default;
		}

		$d = json_decode((string) @file_get_contents($file), true);

		return is_array($d) ? $d : $default;
	}

	public static function writeJson($file, $data)
	{
		return @file_put_contents($file, json_encode($data), LOCK_EX) !== false;
	}

	/* ---------- the site's own maintenance log ---------- */

	public static function log($action, $message, $data = null)
	{
		$file  = self::dataDir() . '/log.json';
		$log   = self::readJson($file);
		$entry = array('time' => time(), 'action' => (string) $action, 'message' => (string) $message);

		if ($data !== null)
		{
			$entry['data'] = $data;
		}

		array_unshift($log, $entry);
		self::writeJson($file, array_slice($log, 0, 300));
	}

	public static function getLog($limit)
	{
		return array_slice(self::readJson(self::dataDir() . '/log.json'), 0, max(1, min(200, (int) $limit)));
	}

	/* ---------- signed requests ---------- */

	private static function header($name)
	{
		$k = 'HTTP_' . strtoupper(str_replace('-', '_', $name));

		return isset($_SERVER[$k]) ? (string) $_SERVER[$k] : '';
	}

	public static function body()
	{
		static $raw = null;

		if ($raw === null)
		{
			$raw = (string) file_get_contents('php://input');
		}

		return $raw;
	}

	public static function json()
	{
		$d = json_decode(self::body(), true);

		return is_array($d) ? $d : array();
	}

	private static function authenticate($route)
	{
		$sig   = strtolower(self::header('X-WCC-Signature'));
		$ts    = (int) self::header('X-WCC-Timestamp');
		$nonce = self::header('X-WCC-Nonce');

		if ($sig === '')
		{
			throw new WccHttpError(401, 'wcc_forbidden', 'Not authorised.');
		}

		if (!$ts || abs(time() - $ts) > self::MAX_SKEW)
		{
			throw new WccHttpError(401, 'wcc_stale', 'Request timestamp is missing or too old.');
		}

		if (!preg_match('/^[A-Za-z0-9_-]{16,64}$/', $nonce))
		{
			throw new WccHttpError(401, 'wcc_nonce', 'Invalid nonce.');
		}

		$method   = strtoupper(isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET');
		$payload  = $ts . "\n" . $nonce . "\n" . $method . "\n" . self::NS . $route . "\n" . self::body();
		$expected = hash_hmac('sha256', $payload, self::key());

		if (!hash_equals($expected, $sig))
		{
			throw new WccHttpError(401, 'wcc_signature', 'Invalid signature.');
		}

		// Replay protection
		$file   = self::dataDir() . '/nonces.json';
		$nonces = self::readJson($file);
		$now    = time();

		foreach ($nonces as $n => $t)
		{
			if ($t < $now - self::NONCE_TTL)
			{
				unset($nonces[$n]);
			}
		}

		if (isset($nonces[$nonce]))
		{
			throw new WccHttpError(401, 'wcc_replay', 'Nonce already used.');
		}

		$nonces[$nonce] = $now;
		self::writeJson($file, $nonces);
	}

	public static function respond($status, $data)
	{
		while (ob_get_level() > 0)
		{
			@ob_end_clean();
		}

		if (!headers_sent())
		{
			http_response_code((int) $status);
			header('Content-Type: application/json; charset=utf-8');
			header('Cache-Control: no-store, no-cache, must-revalidate');
			header('X-Robots-Tag: noindex');
		}

		echo json_encode($data);
		exit;
	}

	public static function serve($route)
	{
		$route = '/' . trim(preg_replace('#[^a-z0-9/_-]#i', '', $route), '/');

		if (strpos($route, self::NS . '/') === 0)
		{
			$route = substr($route, strlen(self::NS));
		}

		@ini_set('display_errors', '0');
		ob_start();

		try
		{
			self::authenticate($route);
			self::respond(200, self::dispatch($route, strtoupper(isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET')));
		}
		catch (WccHttpError $e)
		{
			self::respond($e->status, array('code' => $e->wcc, 'message' => $e->getMessage()));
		}
		catch (\Throwable $e)
		{
			self::respond(500, array('code' => 'wcc_error', 'message' => $e->getMessage() . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')'));
		}
	}

	private static function dispatch($route, $method)
	{
		$in = self::json();
		$q  = function ($name, $default = '') {
			return isset($_GET[$name]) ? (string) $_GET[$name] : $default;
		};

		switch ($method . ' ' . $route)
		{
			case 'GET /ping':
				return array('ok' => true, 'connector' => self::VERSION, 'cms' => 'joomla', 'site' => WccSite::rootUrl(), 'time' => time());

			case 'GET /status':
				return WccSite::status();

			case 'POST /check':
				return WccSite::checkUpdates();

			case 'GET /health':
				return WccSite::health();

			case 'POST /update':
				return WccSite::updateExtensions(isset($in['items']) && is_array($in['items']) ? $in['items'] : array());

			case 'POST /cache/purge':
				return WccSite::purgeCaches();

			case 'POST /login-link':
				return WccSite::createLoginLink($in);

			case 'GET /log':
				return self::getLog((int) $q('limit', '50'));

			case 'POST /diagnose':
				return WccRepair::diagnose();

			case 'POST /repair':
				return WccRepair::repair();

			case 'GET /content/export':
				return WccContent::export();

			case 'POST /content/pages':
				return WccContent::savePages($in);

			case 'POST /content/hide-menu':
				return WccContent::hideMenu($in);

			case 'GET /seo/read':
				return WccSeo::read();

			case 'POST /seo/apply':
				return WccSeo::apply($in);

			case 'POST /design/install':
				return WccRepair::installDesign($in);

			case 'POST /self-update':
				return WccRepair::selfUpdate();

			case 'POST /plugins/disable-third-party':
				return WccSite::disableThirdPartyPlugins();

			case 'POST /plugins/restore':
				return WccSite::restoreDisabledPlugins();

			case 'GET /backups':
				return WccBackup::all();

			case 'POST /backup/start':
				return WccBackup::start(isset($in['label']) ? (string) $in['label'] : '', isset($in['scope']) ? (string) $in['scope'] : 'full');

			case 'POST /backup/step':
				return WccBackup::step(isset($in['id']) ? (string) $in['id'] : '');

			case 'POST /backup/delete':
				return WccBackup::delete(isset($in['id']) ? (string) $in['id'] : '');

			case 'POST /backup/link':
				return WccBackup::downloadLink(isset($in['id']) ? (string) $in['id'] : '', isset($in['part']) ? (string) $in['part'] : '');

			case 'POST /upgrade/prepare':
				return WccUpgrade::prepare($in);

			case 'POST /upgrade/download':
				return WccUpgrade::download();

			case 'GET /upgrade/state':
				return WccUpgrade::publicState();

			case 'POST /upgrade/finalise':
				return WccUpgrade::finalise();

			case 'POST /upgrade/cancel':
				return WccUpgrade::cancel();
		}

		throw new WccHttpError(404, 'wcc_no_route', 'Unknown request.');
	}
}
