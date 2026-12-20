<?php
/**
 * Web Culture Connector: finding out why the site fails to load, and getting it loading again.
 *
 * diagnose: loads the home page with a one-time marker, so the plugin can record the real PHP error behind a "500" page.
 * repair:   repeats "diagnose, switch off the extension the error comes from" until the home page loads or nothing more
 *           can be done safely. Everything it changes is written down so it can be put back.
 * selfUpdate: installs the newest connector from the Web Culture command centre.
 */
defined('_JEXEC') or die;

class WccRepair
{
	const SOURCE = 'https://www.eventureos.com.au/downloads/webculture-connector-joomla.zip';

	private static function probeFile()
	{
		return WccCore::dataDir() . '/probe.json';
	}

	/** Called at the very start of a page load: is this our own test request? Then record whatever goes wrong. */
	public static function watch($token)
	{
		$p = WccCore::readJson(self::probeFile(), null);

		if (!$p || empty($p['token']) || !hash_equals((string) $p['token'], (string) $token) || $p['expires'] < time())
		{
			return;
		}

		$GLOBALS['wcc_probe'] = true;
		register_shutdown_function(function () {
			$e = error_get_last();

			if ($e && in_array($e['type'], array(E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR), true) && !is_file(WccRepair::errorFile()))
			{
				WccCore::writeJson(WccRepair::errorFile(), array('message' => (string) $e['message'], 'file' => WccRepair::rel($e['file']), 'line' => (int) $e['line'], 'paths' => array(WccRepair::rel($e['file']))));
			}
		});
	}

	public static function errorFile()
	{
		return WccCore::dataDir() . '/probe-error.json';
	}

	public static function rel($file)
	{
		$file = str_replace('\\', '/', (string) $file);
		$root = rtrim(str_replace('\\', '/', JPATH_ROOT), '/') . '/';

		return strpos($file, $root) === 0 ? substr($file, strlen($root)) : $file;
	}

	/** Joomla caught an error while building a page (the plugin's onError event). */
	public static function caught($args)
	{
		if (empty($GLOBALS['wcc_probe']))
		{
			return;
		}

		$t = null;

		foreach ($args as $a)
		{
			if ($a instanceof \Throwable)
			{
				$t = $a;
				break;
			}

			if (is_object($a) && method_exists($a, 'getError') && $a->getError() instanceof \Throwable)
			{
				$t = $a->getError();
				break;
			}
		}

		if (!$t)
		{
			return;
		}

		// the deepest cause is the useful one
		while ($t->getPrevious())
		{
			$t = $t->getPrevious();
		}

		$paths = array(self::rel($t->getFile()));

		foreach ($t->getTrace() as $f)
		{
			if (!empty($f['file']))
			{
				$paths[] = self::rel($f['file']);
			}
		}

		WccCore::writeJson(self::errorFile(), array('message' => $t->getMessage(), 'code' => (int) $t->getCode(), 'file' => self::rel($t->getFile()), 'line' => (int) $t->getLine(),
			'paths' => array_slice(array_values(array_unique($paths)), 0, 40)));
	}

	public static function diagnose()
	{
		@unlink(self::errorFile());
		$token = bin2hex(random_bytes(16));
		WccCore::writeJson(self::probeFile(), array('token' => $token, 'expires' => time() + 60));
		$health = WccSite::health('wcc_probe=' . $token);
		@unlink(self::probeFile());
		$error = WccCore::readJson(self::errorFile(), null);
		@unlink(self::errorFile());

		// a page-not-found on the home page is still a broken site, but an ordinary 404 elsewhere isn't recorded
		return array('health' => $health, 'error' => $health['ok'] ? null : $error, 'culprit' => $health['ok'] || !$error ? null : self::culprit($error));
	}

	/** Which third-party extension do the error's files belong to? */
	private static function culprit($error)
	{
		foreach ((array) $error['paths'] as $p)
		{
			if (preg_match('#^templates/([^/]+)/#', $p, $m) && !WccSite::isCore('template', $m[1], 0, ''))
			{
				return array('type' => 'template', 'element' => $m[1], 'path' => $p);
			}

			if (preg_match('#^modules/([^/]+)/#', $p, $m) && !WccSite::isCore('module', $m[1], 0, ''))
			{
				return array('type' => 'module', 'element' => $m[1], 'path' => $p);
			}

			if (preg_match('#^plugins/([^/]+)/([^/]+)/#', $p, $m) && !WccSite::isCore('plugin', $m[2], 0, $m[1]) && !($m[1] === 'system' && $m[2] === 'webculture'))
			{
				return array('type' => 'plugin', 'folder' => $m[1], 'element' => $m[2], 'path' => $p);
			}

			if (preg_match('#^components/([^/]+)/#', $p, $m) && !WccSite::isCore('component', $m[1], 1, ''))
			{
				return array('type' => 'component', 'element' => $m[1], 'path' => $p);
			}
		}

		// an old template calling something Joomla no longer has shows up inside Joomla's own files: blame the active template if it isn't Joomla's
		$db = WccCore::db();
		$db->setQuery('SELECT ' . $db->quoteName('template') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('home') . ' = ' . $db->quote('1'));
		$tpl = (string) $db->loadResult();

		foreach ((array) $error['paths'] as $p)
		{
			if ($tpl !== '' && strpos($p, 'templates/' . $tpl . '/') === 0)
			{
				return array('type' => 'template', 'element' => $tpl, 'path' => $p);
			}
		}

		return null;
	}

	private static function fallbackTemplate()
	{
		$db = WccCore::db();

		foreach (array('cassiopeia', 'protostar', 'beez3') as $t)
		{
			$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('template') . ' = ' . $db->quote($t) . ' ORDER BY ' . $db->quoteName('id'), 0, 1);
			$id = (int) $db->loadResult();

			if ($id && is_dir(JPATH_ROOT . '/templates/' . $t))
			{
				return array('id' => $id, 'template' => $t);
			}
		}

		return null;
	}

	public static function repair()
	{
		@set_time_limit(280);
		$db      = WccCore::db();
		$file    = WccCore::dataDir() . '/repairs.json';
		$done    = WccCore::readJson($file);
		$actions = array();
		$stop    = null;
		$d       = self::diagnose();

		for ($i = 0; $i < 12 && !$d['health']['ok']; $i++)
		{
			$c = $d['culprit'];

			if (!$d['error'])
			{
				$stop = 'The home page fails, but PHP gave no error to work from (' . $d['health']['message'] . ').';
				break;
			}

			if (!$c)
			{
				$stop = "The error doesn't come from a third-party template, module or plugin, so nothing was changed for it.";
				break;
			}

			if ($c['type'] === 'template')
			{
				$fb = self::fallbackTemplate();
				$db->setQuery('SELECT ' . $db->quoteName('id') . ', ' . $db->quoteName('template') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('home') . ' = ' . $db->quote('1'));
				$cur = $db->loadObject();

				if (!$fb || ($cur && $cur->template === $fb['template']))
				{
					$stop = "The site's template fails and there is no Joomla template to fall back to.";
					break;
				}

				$db->setQuery('UPDATE ' . $db->quoteName('#__template_styles') . ' SET ' . $db->quoteName('home') . ' = ' . $db->quote('0') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('home') . ' = ' . $db->quote('1'));
				$db->execute();
				$db->setQuery('UPDATE ' . $db->quoteName('#__template_styles') . ' SET ' . $db->quoteName('home') . ' = ' . $db->quote('1') . ' WHERE ' . $db->quoteName('id') . ' = ' . (int) $fb['id']);
				$db->execute();
				// menu items pinned to a style of the broken template would still use it
				$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('template') . ' = ' . $db->quote($c['element']));
				$styles = array_map('intval', (array) $db->loadColumn());
				$pinned = array();

				if ($styles)
				{
					$db->setQuery('SELECT ' . $db->quoteName('id') . ', ' . $db->quoteName('template_style_id') . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('template_style_id') . ' IN (' . implode(',', $styles) . ')');

					foreach ((array) $db->loadObjectList() as $mi)
					{
						$pinned[(int) $mi->id] = (int) $mi->template_style_id;
					}

					if ($pinned)
					{
						$db->setQuery('UPDATE ' . $db->quoteName('#__menu') . ' SET ' . $db->quoteName('template_style_id') . ' = 0 WHERE ' . $db->quoteName('id') . ' IN (' . implode(',', array_keys($pinned)) . ')');
						$db->execute();
					}
				}

				$done['template'] = isset($done['template']) ? $done['template'] : array('style' => $cur ? (int) $cur->id : 0, 'template' => $cur ? (string) $cur->template : '', 'menu' => $pinned);
				$actions[]        = 'Switched the site design from ' . $c['element'] . ' to ' . $fb['template'] . " (Joomla's own): " . $d['error']['message'];
			}
			elseif ($c['type'] === 'module')
			{
				$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__modules') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('published') . ' = 1 AND ' . $db->quoteName('module') . ' = ' . $db->quote($c['element']));
				$ids = array_map('intval', (array) $db->loadColumn());

				if (!$ids)
				{
					$stop = 'The module ' . $c['element'] . ' fails but is already switched off.';
					break;
				}

				$db->setQuery('UPDATE ' . $db->quoteName('#__modules') . ' SET ' . $db->quoteName('published') . ' = 0 WHERE ' . $db->quoteName('id') . ' IN (' . implode(',', $ids) . ')');
				$db->execute();
				$done['modules'] = array_values(array_unique(array_merge(isset($done['modules']) ? (array) $done['modules'] : array(), $ids)));
				$actions[]       = 'Switched off the module ' . $c['element'] . ' (' . count($ids) . ' on the site): ' . $d['error']['message'];
			}
			elseif ($c['type'] === 'plugin')
			{
				$db->setQuery('SELECT ' . $db->quoteName('extension_id') . ' FROM ' . $db->quoteName('#__extensions') . ' WHERE ' . $db->quoteName('type') . ' = ' . $db->quote('plugin') . ' AND ' . $db->quoteName('enabled') . ' = 1 AND ' . $db->quoteName('folder') . ' = ' . $db->quote($c['folder']) . ' AND ' . $db->quoteName('element') . ' = ' . $db->quote($c['element']));
				$id = (int) $db->loadResult();

				if (!$id)
				{
					$stop = 'The plugin ' . $c['folder'] . '/' . $c['element'] . ' fails but is already switched off.';
					break;
				}

				$db->setQuery('UPDATE ' . $db->quoteName('#__extensions') . ' SET ' . $db->quoteName('enabled') . ' = 0 WHERE ' . $db->quoteName('extension_id') . ' = ' . $id);
				$db->execute();
				$heldFile = WccCore::dataDir() . '/disabled-plugins.json';
				$held     = WccCore::readJson($heldFile);
				$ids      = isset($held['ids']) ? (array) $held['ids'] : array();
				$ids[]    = $id;
				WccCore::writeJson($heldFile, array('ids' => array_values(array_unique(array_map('intval', $ids))), 'time' => time()));
				$actions[] = 'Switched off the plugin ' . $c['folder'] . '/' . $c['element'] . ': ' . $d['error']['message'];
			}
			else
			{
				$stop = 'The error comes from the component ' . $c['element'] . ', which the home page is built on. That needs a version for this Joomla, or the home menu item pointed somewhere else.';
				break;
			}

			WccCore::writeJson($file, $done);
			WccSite::purgeCaches();
			$d = self::diagnose();
		}

		$out = array('ok' => $d['health']['ok'], 'actions' => $actions, 'stopped' => $d['health']['ok'] ? null : $stop, 'health' => $d['health'], 'error' => $d['error'], 'culprit' => $d['culprit']);
		WccCore::log('repair', $d['health']['ok'] ? ($actions ? 'Site repaired: ' . implode(' | ', $actions) : 'Checked: the home page loads.') : 'Repair could not get the home page loading. ' . (string) $stop . ($actions ? ' Done so far: ' . implode(' | ', $actions) : ''), $out);

		return $out;
	}

	public static function selfUpdate()
	{
		@set_time_limit(280);

		if (!class_exists('ZipArchive') || !function_exists('curl_init'))
		{
			throw new WccHttpError(500, 'wcc_selfupdate', 'This server is missing Zip or cURL support in PHP.');
		}

		$tmp = rtrim((string) WccCore::config('tmp_path', JPATH_ROOT . '/tmp'), '/') . '/wcc-update-' . bin2hex(random_bytes(6));
		$zf  = $tmp . '.zip';
		$fp  = @fopen($zf, 'wb');

		if (!$fp)
		{
			throw new WccHttpError(500, 'wcc_tmp', "Could not write to Joomla's temp folder.");
		}

		$ch = curl_init(self::SOURCE . '?v=' . time());
		curl_setopt_array($ch, array(CURLOPT_FILE => $fp, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_TIMEOUT => 120, CURLOPT_FAILONERROR => true, CURLOPT_USERAGENT => 'WebCultureConnector/' . WccCore::VERSION));
		$ok  = curl_exec($ch);
		$err = curl_error($ch);
		curl_close($ch);
		fclose($fp);
		$zip = new \ZipArchive;

		if (!$ok || $zip->open($zf) !== true)
		{
			@unlink($zf);
			throw new WccHttpError(502, 'wcc_selfupdate', 'Could not download the connector' . ($err ? ' (' . $err . ').' : '.'));
		}

		$manifest = (string) $zip->getFromName('webculture.xml');

		if (strpos($manifest, '<filename plugin="webculture">') === false || !preg_match('#<version>([0-9.]+)</version>#', $manifest, $m))
		{
			$zip->close();
			@unlink($zf);
			throw new WccHttpError(502, 'wcc_selfupdate', 'The download is not the Web Culture Connector.');
		}

		@mkdir($tmp, 0755, true);
		$zip->extractTo($tmp);
		$zip->close();
		@unlink($zf);
		$app  = WccCore::app();
		$lang = method_exists($app, 'getLanguage') ? $app->getLanguage() : \Joomla\CMS\Factory::getLanguage();
		$lang->load('lib_joomla', JPATH_ADMINISTRATOR);
		$lang->load('com_installer', JPATH_ADMINISTRATOR);
		ob_start();
		$done = false;
		$fail = null;

		try
		{
			$done = (bool) \Joomla\CMS\Installer\Installer::getInstance()->install($tmp);
		}
		catch (\Throwable $e)
		{
			$fail = $e->getMessage();
		}

		ob_end_clean();
		self::rrmdir($tmp);

		if (function_exists('opcache_reset'))
		{
			@opcache_reset();
		}

		if (!$done)
		{
			throw new WccHttpError(500, 'wcc_selfupdate', 'Joomla could not install the connector update' . ($fail ? ': ' . $fail : '.'));
		}

		WccCore::log('connector', 'Connector updated from ' . WccCore::VERSION . ' to ' . $m[1] . '.');

		return array('ok' => true, 'from' => WccCore::VERSION, 'to' => $m[1]);
	}

	/**
	 * Install a site design (a Joomla template) made by Web Culture and make it the site's design.
	 * Only from the Web Culture command centre's own downloads. If the home page fails with it, the old design goes back.
	 */
	public static function installDesign($in)
	{
		@set_time_limit(280);
		$url = isset($in['url']) ? (string) $in['url'] : '';

		// a design made by Web Culture: either one of its published packages, or one kept with this website in EventureOS
		// (that address carries a short-lived token signed with this site's own connection key)
		if (!preg_match('#^https://www\.eventureos\.com\.au/(downloads/joomla-templates/[a-z0-9_-]+|api/public/design/[A-Za-z0-9._-]+)\.zip$#', $url))
		{
			throw new WccHttpError(400, 'wcc_design_url', 'That is not a Web Culture design download.');
		}

		if (!class_exists('ZipArchive') || !function_exists('curl_init'))
		{
			throw new WccHttpError(500, 'wcc_design', 'This server is missing Zip or cURL support in PHP.');
		}

		$tmp = rtrim((string) WccCore::config('tmp_path', JPATH_ROOT . '/tmp'), '/') . '/wcc-design-' . bin2hex(random_bytes(6));
		$zf  = $tmp . '.zip';
		$fp  = @fopen($zf, 'wb');

		if (!$fp)
		{
			throw new WccHttpError(500, 'wcc_tmp', "Could not write to Joomla's temp folder.");
		}

		$ch = curl_init($url . '?v=' . time());
		curl_setopt_array($ch, array(CURLOPT_FILE => $fp, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_TIMEOUT => 120, CURLOPT_FAILONERROR => true, CURLOPT_USERAGENT => 'WebCultureConnector/' . WccCore::VERSION));
		$ok  = curl_exec($ch);
		$err = curl_error($ch);
		curl_close($ch);
		fclose($fp);
		$zip = new \ZipArchive;

		if (!$ok || $zip->open($zf) !== true)
		{
			@unlink($zf);
			throw new WccHttpError(502, 'wcc_design', 'Could not download the design' . ($err ? ' (' . $err . ').' : '.'));
		}

		$manifest = (string) $zip->getFromName('templateDetails.xml');

		if (!preg_match('#<extension[^>]*type="template"[^>]*client="site"#', $manifest) || !preg_match('#<name>([a-z0-9_-]+)</name>#', $manifest, $m))
		{
			$zip->close();
			@unlink($zf);
			throw new WccHttpError(502, 'wcc_design', 'The download is not a site design.');
		}

		$name = $m[1];
		@mkdir($tmp, 0755, true);
		$zip->extractTo($tmp);
		$zip->close();
		@unlink($zf);
		$app  = WccCore::app();
		$lang = method_exists($app, 'getLanguage') ? $app->getLanguage() : \Joomla\CMS\Factory::getLanguage();
		$lang->load('lib_joomla', JPATH_ADMINISTRATOR);
		$lang->load('com_installer', JPATH_ADMINISTRATOR);
		ob_start();
		$done = false;
		$fail = null;

		try
		{
			$done = (bool) \Joomla\CMS\Installer\Installer::getInstance()->install($tmp);
		}
		catch (\Throwable $e)
		{
			$fail = $e->getMessage();
		}

		ob_end_clean();
		self::rrmdir($tmp);
		$db = WccCore::db();
		$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('template') . ' = ' . $db->quote($name) . ' ORDER BY ' . $db->quoteName('id'), 0, 1);
		$style = (int) $db->loadResult();

		if (!$done || !$style)
		{
			throw new WccHttpError(500, 'wcc_design', 'Joomla could not install the design' . ($fail ? ': ' . $fail : '.'));
		}

		$db->setQuery('SELECT ' . $db->quoteName('id') . ', ' . $db->quoteName('template') . ' FROM ' . $db->quoteName('#__template_styles') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('home') . ' = ' . $db->quote('1'));
		$before = $db->loadObject();
		$set    = function ($id) use ($db) {
			$db->setQuery('UPDATE ' . $db->quoteName('#__template_styles') . ' SET ' . $db->quoteName('home') . ' = ' . $db->quote('0') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('home') . ' = ' . $db->quote('1'));
			$db->execute();
			$db->setQuery('UPDATE ' . $db->quoteName('#__template_styles') . ' SET ' . $db->quoteName('home') . ' = ' . $db->quote('1') . ' WHERE ' . $db->quoteName('id') . ' = ' . (int) $id);
			$db->execute();
		};
		$set($style);
		WccSite::purgeCaches();
		$d = self::diagnose();

		if (!$d['health']['ok'] && $before && (int) $before->id !== $style)
		{
			$set((int) $before->id);
			WccSite::purgeCaches();
			$why = $d['error'] ? $d['error']['message'] . ' (' . $d['error']['file'] . ':' . $d['error']['line'] . ')' : $d['health']['message'];
			WccCore::log('design', 'The design ' . $name . ' was installed but the home page failed with it, so ' . $before->template . ' was put back: ' . $why);

			throw new WccHttpError(500, 'wcc_design_failed', 'The home page failed with the new design, so the previous one (' . $before->template . ') was put back. ' . $why);
		}

		WccCore::log('design', 'Site design changed' . ($before ? ' from ' . $before->template : '') . ' to ' . $name . '.');

		return array('ok' => true, 'template' => $name, 'previous' => $before ? (string) $before->template : null, 'health' => $d['health']);
	}

	private static function rrmdir($dir)
	{
		foreach ((array) @scandir($dir) as $f)
		{
			if ($f !== '.' && $f !== '..')
			{
				is_dir($dir . '/' . $f) ? self::rrmdir($dir . '/' . $f) : @unlink($dir . '/' . $f);
			}
		}

		@rmdir($dir);
	}
}
