<?php
/**
 * Web Culture Connector: what the site is running, updates for extensions, caches, the support sign-in link.
 */
defined('_JEXEC') or die;

use Joomla\CMS\Factory;
use Joomla\CMS\Uri\Uri;

class WccSite
{
	public static function rootUrl()
	{
		return preg_replace('#/index\.php$#', '', rtrim(Uri::root(), '/'));
	}

	public static function isCore($type, $element, $clientId, $folder)
	{
		if ($type === 'plugin' && $folder === 'system' && $element === 'webculture')
		{
			return false;
		}

		if (method_exists('Joomla\CMS\Extension\ExtensionHelper', 'checkIfCoreExtension'))
		{
			return (bool) \Joomla\CMS\Extension\ExtensionHelper::checkIfCoreExtension($type, $element, (int) $clientId, (string) $folder);
		}

		return false;
	}

	private static function dbInfo()
	{
		$db      = WccCore::db();
		$version = (string) $db->getVersion();
		$type    = method_exists($db, 'getServerType') ? (string) $db->getServerType() : (string) $db->getName();

		if ($type === 'mysql' && stripos($version, 'mariadb') !== false)
		{
			$type = 'mariadb';
		}

		// MariaDB reports e.g. "5.5.5-10.6.18-MariaDB": keep the real version
		if ($type === 'mariadb' && preg_match('/(\d+\.\d+\.\d+)-MariaDB/i', $version, $m))
		{
			$version = $m[1];
		}
		elseif (preg_match('/^(\d+\.\d+(\.\d+)?)/', $version, $m))
		{
			$version = $m[1];
		}

		return array('type' => $type, 'version' => $version, 'raw' => (string) $db->getVersion());
	}

	public static function extensions()
	{
		$db = WccCore::db();
		$db->setQuery('SELECT e.' . $db->quoteName('extension_id') . ', e.' . $db->quoteName('name') . ', e.' . $db->quoteName('type') . ', e.' . $db->quoteName('element')
			. ', e.' . $db->quoteName('folder') . ', e.' . $db->quoteName('client_id') . ', e.' . $db->quoteName('enabled') . ', e.' . $db->quoteName('manifest_cache')
			. ' FROM ' . $db->quoteName('#__extensions') . ' AS e ORDER BY e.' . $db->quoteName('type') . ', e.' . $db->quoteName('name'));
		$rows = (array) $db->loadObjectList();

		$db->setQuery('SELECT ' . $db->quoteName('update_id') . ', ' . $db->quoteName('extension_id') . ', ' . $db->quoteName('version') . ' FROM ' . $db->quoteName('#__updates') . ' WHERE ' . $db->quoteName('extension_id') . ' <> 0');
		$updates = array();

		foreach ((array) $db->loadObjectList() as $u)
		{
			$updates[(int) $u->extension_id] = array('id' => (int) $u->update_id, 'version' => (string) $u->version);
		}

		$out = array();

		foreach ($rows as $r)
		{
			$m    = json_decode((string) $r->manifest_cache, true);
			$core = self::isCore($r->type, $r->element, $r->client_id, $r->folder);
			$id   = (int) $r->extension_id;

			// the full core list is long and never needs a decision: send third-party extensions, plus anything with an update
			if ($core && !isset($updates[$id]))
			{
				continue;
			}

			$out[] = array(
				'id'      => $id,
				'name'    => (string) (is_array($m) && !empty($m['name']) ? $m['name'] : $r->name),
				'type'    => (string) $r->type,
				'element' => (string) $r->element,
				'folder'  => (string) $r->folder,
				'client'  => (int) $r->client_id,
				'version' => (string) (is_array($m) && isset($m['version']) ? $m['version'] : ''),
				'author'  => (string) (is_array($m) && isset($m['author']) ? $m['author'] : ''),
				'enabled' => (int) $r->enabled === 1,
				'core'    => $core,
				'update'  => isset($updates[$id]) ? $updates[$id]['version'] : null,
			);
		}

		return $out;
	}

	private static function templates()
	{
		$db = WccCore::db();
		$db->setQuery('SELECT ' . $db->quoteName('template') . ', ' . $db->quoteName('client_id') . ', ' . $db->quoteName('title') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('home') . ' = ' . $db->quote('1'));
		$out = array('site' => null, 'admin' => null);

		foreach ((array) $db->loadObjectList() as $t)
		{
			$which       = (int) $t->client_id === 1 ? 'admin' : 'site';
			$out[$which] = array('template' => (string) $t->template, 'style' => (string) $t->title, 'core' => self::isCore('template', $t->template, (int) $t->client_id, ''));
		}

		return $out;
	}

	public static function status()
	{
		$db = WccCore::db();
		$db->setQuery('SELECT COUNT(*) FROM ' . $db->quoteName('#__user_usergroup_map') . ' AS m INNER JOIN ' . $db->quoteName('#__users') . ' AS u ON u.' . $db->quoteName('id') . ' = m.' . $db->quoteName('user_id')
			. ' WHERE m.' . $db->quoteName('group_id') . ' = 8 AND u.' . $db->quoteName('block') . ' = 0');
		$supers = (int) $db->loadResult();

		$db->setQuery('SELECT u.' . $db->quoteName('version') . ' FROM ' . $db->quoteName('#__updates') . ' AS u INNER JOIN ' . $db->quoteName('#__extensions') . ' AS e ON e.' . $db->quoteName('extension_id') . ' = u.' . $db->quoteName('extension_id')
			. ' WHERE e.' . $db->quoteName('type') . ' = ' . $db->quote('file') . ' AND e.' . $db->quoteName('element') . ' = ' . $db->quote('joomla'));
		$coreUpdate = null;

		foreach ((array) $db->loadColumn() as $v)
		{
			if (version_compare((string) $v, JVERSION, '>') && (!$coreUpdate || version_compare((string) $v, $coreUpdate, '>')))
			{
				$coreUpdate = (string) $v;
			}
		}

		$ext        = self::extensions();
		$extUpdates = 0;

		foreach ($ext as $e)
		{
			if ($e['update'] && !($e['type'] === 'file' && $e['element'] === 'joomla'))
			{
				$extUpdates++;
			}
		}

		$tmp   = (string) WccCore::config('tmp_path', JPATH_ROOT . '/tmp');
		$free  = @disk_free_space(JPATH_ROOT);
		$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
		$held  = WccCore::readJson(WccCore::dataDir() . '/disabled-plugins.json');

		return array(
			'site'        => array('name' => (string) WccCore::config('sitename', ''), 'url' => self::rootUrl()),
			'connector'   => WccCore::VERSION,
			'cms'         => 'joomla',
			'environment' => array(
				'joomla'         => JVERSION,
				'joomla_update'  => $coreUpdate ? (string) $coreUpdate : null,
				'php'            => PHP_VERSION,
				'db'             => self::dbInfo(),
				'https'          => $https,
				'debug'          => (bool) WccCore::config('debug', false),
				'offline'        => (bool) WccCore::config('offline', false),
				'disk_free_mb'   => $free === false ? null : (int) floor($free / 1048576),
				'super_users'    => $supers,
				'zip'            => class_exists('ZipArchive'),
				'curl'           => function_exists('curl_init'),
				'tmp_writable'   => is_dir($tmp) && is_writable($tmp),
				'root_writable'  => is_writable(JPATH_ROOT) && is_writable(JPATH_ROOT . '/libraries') && is_writable(JPATH_ADMINISTRATOR),
				'memory_limit'   => (string) ini_get('memory_limit'),
				'max_execution'  => (int) ini_get('max_execution_time'),
				'templates'      => self::templates(),
				'plugins_held'   => count(isset($held['ids']) ? (array) $held['ids'] : array()),
			),
			'updates'     => array('core' => $coreUpdate ? 1 : 0, 'extensions' => $extUpdates),
			'extensions'  => $ext,
			'upgrade'     => WccUpgrade::publicState(),
		);
	}

	public static function checkUpdates()
	{
		// drop the cached list so Joomla asks its update servers again
		$db = WccCore::db();

		try
		{
			$db->setQuery('UPDATE ' . $db->quoteName('#__update_sites') . ' SET ' . $db->quoteName('last_check_timestamp') . ' = 0');
			$db->execute();
			\Joomla\CMS\Updater\Updater::getInstance()->findUpdates(0, 0);
		}
		catch (\Throwable $e)
		{
			WccCore::log('check', 'Update check failed: ' . $e->getMessage());
		}

		return self::status();
	}

	public static function health($extra = '')
	{
		$url = self::rootUrl() . '/?wcc_health=' . time() . ($extra !== '' ? '&' . $extra : '');

		if (!function_exists('curl_init'))
		{
			return array('ok' => true, 'code' => 0, 'message' => 'Not checked (no cURL on this server).');
		}

		$ch = curl_init($url);
		curl_setopt_array($ch, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 4, CURLOPT_TIMEOUT => 25, CURLOPT_USERAGENT => 'WebCultureConnector/' . WccCore::VERSION, CURLOPT_SSL_VERIFYPEER => false));
		$body = (string) curl_exec($ch);
		$code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
		$err  = curl_error($ch);
		curl_close($ch);

		if ($err)
		{
			return array('ok' => false, 'code' => 0, 'message' => 'Could not load the home page: ' . $err);
		}

		$fatal = (bool) preg_match('/Fatal error|Parse error|Uncaught (Error|Exception)|An error has occurred while processing your request|Call to undefined/i', substr($body, 0, 200000));
		// an offline site answers 503 with its own offline page: that's a setting, not a fault
		$ok    = ($code >= 200 && $code < 400 || ($code === 503 && WccCore::config('offline', false))) && !$fatal && strlen($body) > 200;

		return array('ok' => $ok, 'code' => $code, 'message' => $ok ? 'Home page loads.' : ($fatal ? 'The home page shows a PHP error.' : 'The home page answered with HTTP ' . $code . '.'));
	}

	/** Update third-party extensions through Joomla's own installer. Never touches Joomla itself (that's the upgrade steps). */
	public static function updateExtensions($ids)
	{
		$ids    = array_values(array_filter(array_map('intval', (array) $ids)));
		$before = self::health();
		$db     = WccCore::db();
		$db->setQuery('SELECT u.' . $db->quoteName('update_id') . ', u.' . $db->quoteName('extension_id') . ', u.' . $db->quoteName('version') . ', e.' . $db->quoteName('name') . ', e.' . $db->quoteName('type') . ', e.' . $db->quoteName('element')
			. ', e.' . $db->quoteName('folder') . ', e.' . $db->quoteName('manifest_cache') . ' FROM ' . $db->quoteName('#__updates') . ' AS u INNER JOIN ' . $db->quoteName('#__extensions') . ' AS e ON e.' . $db->quoteName('extension_id') . ' = u.' . $db->quoteName('extension_id'));
		$todo = array();

		foreach ((array) $db->loadObjectList() as $u)
		{
			if (($u->type === 'file' && $u->element === 'joomla') || ($ids && !in_array((int) $u->extension_id, $ids, true)))
			{
				continue;
			}

			$todo[] = $u;
		}

		$results = array();

		if ($todo)
		{
			$app  = WccCore::app();
			$lang = method_exists($app, 'getLanguage') ? $app->getLanguage() : Factory::getLanguage();
			$lang->load('com_installer', JPATH_ADMINISTRATOR);
			$lang->load('lib_joomla', JPATH_ADMINISTRATOR);

			if (method_exists($app, 'bootComponent'))
			{
				$model = $app->bootComponent('com_installer')->getMVCFactory()->createModel('Update', 'Administrator', array('ignore_request' => true));
			}
			else
			{
				\JModelLegacy::addIncludePath(JPATH_ADMINISTRATOR . '/components/com_installer/models', 'InstallerModel');
				$model = \JModelLegacy::getInstance('Update', 'InstallerModel', array('ignore_request' => true));
			}

			foreach ($todo as $u)
			{
				$m    = json_decode((string) $u->manifest_cache, true);
				$from = is_array($m) && isset($m['version']) ? (string) $m['version'] : null;
				$err  = null;

				try
				{
					$model->update(array((int) $u->update_id), 3);
				}
				catch (\Throwable $e)
				{
					$err = $e->getMessage();
				}

				$db->setQuery('SELECT ' . $db->quoteName('manifest_cache') . ' FROM ' . $db->quoteName('#__extensions') . ' WHERE ' . $db->quoteName('extension_id') . ' = ' . (int) $u->extension_id);
				$m2  = json_decode((string) $db->loadResult(), true);
				$now = is_array($m2) && isset($m2['version']) ? (string) $m2['version'] : null;
				$ok  = !$err && $now !== null && $now !== $from;

				$results[] = array('id' => (int) $u->extension_id, 'name' => (string) (is_array($m) && !empty($m['name']) ? $m['name'] : $u->name), 'from' => $from, 'to' => $ok ? $now : (string) $u->version, 'ok' => $ok,
					'error' => $ok ? null : ($err ?: 'Joomla did not install the update (it may need a download key or a newer Joomla).'));
			}
		}

		$after = self::health();
		$done  = count(array_filter($results, function ($r) {
			return $r['ok'];
		}));
		$summary = $results ? ($done . ' of ' . count($results) . ' extension update' . (count($results) === 1 ? '' : 's') . ' installed.') : 'No extension updates to install.';
		$out     = array('summary' => $summary, 'extensions' => $results, 'health_before' => $before, 'health_after' => $after);
		WccCore::log('update', $summary, $out);

		return $out;
	}

	public static function purgeCaches()
	{
		$done = array();

		foreach (array('site' => JPATH_ROOT . '/cache', 'administrator' => JPATH_ADMINISTRATOR . '/cache') as $label => $dir)
		{
			if (is_dir($dir))
			{
				self::emptyDir($dir);
				$done[] = $label;
			}
		}

		if (function_exists('opcache_reset'))
		{
			@opcache_reset();
			$done[] = 'opcache';
		}

		WccCore::log('cache', 'Caches cleared: ' . implode(', ', $done));

		return array('purged' => $done);
	}

	private static function emptyDir($dir)
	{
		foreach ((array) @scandir($dir) as $f)
		{
			if ($f === '.' || $f === '..' || $f === 'index.html' || $f === '.htaccess')
			{
				continue;
			}

			$p = $dir . '/' . $f;

			if (is_dir($p) && !is_link($p))
			{
				self::emptyDir($p);
				@rmdir($p);
			}
			else
			{
				@unlink($p);
			}
		}
	}

	/* ---------- third-party plugins: switch off before a big version jump, back on afterwards ---------- */

	public static function disableThirdPartyPlugins()
	{
		$db = WccCore::db();
		$db->setQuery('SELECT ' . $db->quoteName('extension_id') . ', ' . $db->quoteName('name') . ', ' . $db->quoteName('element') . ', ' . $db->quoteName('folder') . ' FROM ' . $db->quoteName('#__extensions')
			. ' WHERE ' . $db->quoteName('type') . ' = ' . $db->quote('plugin') . ' AND ' . $db->quoteName('enabled') . ' = 1');
		$file = WccCore::dataDir() . '/disabled-plugins.json';
		$held = WccCore::readJson($file);
		$ids  = isset($held['ids']) ? array_map('intval', (array) $held['ids']) : array();
		$now  = array();

		foreach ((array) $db->loadObjectList() as $p)
		{
			if (self::isCore('plugin', $p->element, 0, $p->folder) || ($p->folder === 'system' && $p->element === 'webculture'))
			{
				continue;
			}

			$ids[] = (int) $p->extension_id;
			$now[] = $p->folder . '/' . $p->element;
		}

		$ids = array_values(array_unique($ids));

		if ($now)
		{
			$db->setQuery('UPDATE ' . $db->quoteName('#__extensions') . ' SET ' . $db->quoteName('enabled') . ' = 0 WHERE ' . $db->quoteName('extension_id') . ' IN (' . implode(',', $ids) . ')');
			$db->execute();
			WccCore::writeJson($file, array('ids' => $ids, 'time' => time()));
			WccCore::log('plugins', 'Switched off ' . count($now) . ' third-party plugin' . (count($now) === 1 ? '' : 's') . ' before upgrading: ' . implode(', ', $now));
		}

		return array('disabled' => $now, 'held' => count($ids));
	}

	public static function restoreDisabledPlugins()
	{
		$file = WccCore::dataDir() . '/disabled-plugins.json';
		$held = WccCore::readJson($file);
		$ids  = isset($held['ids']) ? array_values(array_filter(array_map('intval', (array) $held['ids']))) : array();

		if ($ids)
		{
			$db = WccCore::db();
			$db->setQuery('UPDATE ' . $db->quoteName('#__extensions') . ' SET ' . $db->quoteName('enabled') . ' = 1 WHERE ' . $db->quoteName('extension_id') . ' IN (' . implode(',', $ids) . ')');
			$db->execute();
			@unlink($file);
			WccCore::log('plugins', 'Switched ' . count($ids) . ' third-party plugin' . (count($ids) === 1 ? '' : 's') . ' back on.');
		}

		return array('enabled' => count($ids), 'health' => self::health());
	}

	/* ---------- one-click support sign-in ---------- */

	private static function superUserId($field = 'id')
	{
		$db = WccCore::db();
		$db->setQuery('SELECT u.' . $db->quoteName($field === 'username' ? 'username' : 'id') . ' FROM ' . $db->quoteName('#__users') . ' AS u INNER JOIN ' . $db->quoteName('#__user_usergroup_map') . ' AS m ON m.' . $db->quoteName('user_id') . ' = u.' . $db->quoteName('id')
			. ' WHERE m.' . $db->quoteName('group_id') . ' = 8 AND u.' . $db->quoteName('block') . ' = 0 ORDER BY u.' . $db->quoteName('id') . ' ASC', 0, 1);

		$v = $db->loadResult();

		return $field === 'username' ? (string) $v : (int) $v;
	}

	public static function createLoginLink($in)
	{
		$p = WccCore::params();

		if (isset($p['support_login']) && (string) $p['support_login'] === '0')
		{
			throw new WccHttpError(403, 'wcc_login_off', 'One-click support sign-in is switched off on this site (the Web Culture Connector plugin settings).');
		}

		if (!self::superUserId())
		{
			throw new WccHttpError(409, 'wcc_login_user', 'This site has no Super User account to sign in as.');
		}

		$who    = substr(trim(preg_replace('/[^\p{L}\p{N} .@\'-]/u', '', isset($in['who']) ? (string) $in['who'] : 'Web Culture support')), 0, 80);
		$token  = bin2hex(random_bytes(32));
		$file   = WccCore::dataDir() . '/logins.json';
		$logins = WccCore::readJson($file);

		foreach ($logins as $h => $l)
		{
			if ($l['expires'] < time())
			{
				unset($logins[$h]);
			}
		}

		$logins[hash('sha256', $token)] = array('expires' => time() + 60, 'who' => $who);
		WccCore::writeJson($file, $logins);

		return array('url' => self::rootUrl() . '/administrator/index.php?wcc_login=' . $token, 'expires_in' => 60, 'as' => self::superUserId('username'), 'connector' => WccCore::VERSION);
	}

	public static function signIn($token)
	{
		$app = WccCore::app();

		if (!preg_match('/^[a-f0-9]{64}$/', $token) || !method_exists($app, 'isClient') || !$app->isClient('administrator'))
		{
			return;
		}

		$file   = WccCore::dataDir() . '/logins.json';
		$logins = WccCore::readJson($file);
		$hash   = hash('sha256', $token);

		if (!isset($logins[$hash]) || $logins[$hash]['expires'] < time())
		{
			unset($logins[$hash]);
			WccCore::writeJson($file, $logins);
			header('Content-Type: text/plain; charset=utf-8', true, 403);
			echo 'This sign-in link has expired or was already used. Make a new one from the command centre.';
			exit;
		}

		$who = (string) $logins[$hash]['who'];
		unset($logins[$hash]);
		WccCore::writeJson($file, $logins);

		$id = self::superUserId();

		if (!$id)
		{
			return;
		}

		if (method_exists('Joomla\CMS\Factory', 'getContainer'))
		{
			// Joomla 4, 5, 6
			$user    = Factory::getContainer()->get('Joomla\CMS\User\UserFactoryInterface')->loadUserById($id);
			$session = $app->getSession();
			$session->set('user', $user);
			$app->loadIdentity($user);
			$app->checkSession();
		}
		else
		{
			// Joomla 3
			$user    = Factory::getUser($id);
			$session = Factory::getSession();
			$session->set('user', $user);
			$app->checkSession();
			$db = WccCore::db();
			$db->setQuery('UPDATE ' . $db->quoteName('#__session') . ' SET ' . $db->quoteName('guest') . ' = 0, ' . $db->quoteName('username') . ' = ' . $db->quote($user->username) . ', ' . $db->quoteName('userid') . ' = ' . (int) $user->id
				. ' WHERE ' . $db->quoteName('session_id') . ' = ' . $db->quote($session->getId()));
			$db->execute();
		}

		WccCore::log('login', $who . ' signed in from the command centre.');
		$app->redirect(self::rootUrl() . '/administrator/index.php');
	}
}
