<?php
/**
 * Web Culture Connector: moving Joomla to a newer version, one step at a time.
 *
 *   prepare  -> checks the server can run the target version, optionally switches third-party plugins off
 *   download -> fetches Joomla's official update package for that version
 *   extract  -> (extract.php, on its own, without Joomla running) puts the new files in place, a few seconds per call
 *   finalise -> runs Joomla's own finishing-up (database changes, old files removed) under the new version
 *
 * Big jumps go through the last release of each series: 3.10 -> 4.4 -> 5.4 -> 6.
 */
defined('_JEXEC') or die;

class WccUpgrade
{
	/** What each major version needs, from Joomla's technical requirements. */
	private static $needs = array(
		3 => array('php' => '5.3.10', 'mysql' => '5.1', 'mariadb' => '5.1', 'postgresql' => '9.1'),
		4 => array('php' => '7.2.5', 'mysql' => '5.6', 'mariadb' => '10.1', 'postgresql' => '11.0'),
		5 => array('php' => '8.1.0', 'mysql' => '8.0.13', 'mariadb' => '10.4.0', 'postgresql' => '12.0'),
		6 => array('php' => '8.3.0', 'mysql' => '8.0.13', 'mariadb' => '10.4.0', 'postgresql' => '12.0'),
	);

	/** The last series of each major: a site must be on it before jumping to the next major. */
	private static $bridge = array(3 => '3.10.0', 4 => '4.4.0', 5 => '5.4.0');

	public static function stateFile()
	{
		return dirname(__DIR__) . '/upgrade-state.php';
	}

	public static function read()
	{
		$f = self::stateFile();

		if (!is_file($f))
		{
			return null;
		}

		if (function_exists('opcache_invalidate'))
		{
			@opcache_invalidate($f, true);
		}

		$s = include $f;

		return is_array($s) ? $s : null;
	}

	public static function write($state)
	{
		$f   = self::stateFile();
		$php = "<?php\ndefined('_WCC_EXTRACT') or defined('_JEXEC') or die;\nreturn " . var_export($state, true) . ";\n";

		if (@file_put_contents($f, $php, LOCK_EX) === false)
		{
			throw new WccHttpError(500, 'wcc_state', 'Could not write to the connector folder (plugins/system/webculture). Check file permissions.');
		}

		if (function_exists('opcache_invalidate'))
		{
			@opcache_invalidate($f, true);
		}
	}

	public static function publicState()
	{
		$s = self::read();

		if (!$s)
		{
			return null;
		}

		return array('from' => $s['from'], 'target' => $s['target'], 'phase' => $s['phase'], 'index' => (int) $s['index'], 'total' => (int) $s['total'], 'started' => (int) $s['started'],
			'warnings' => isset($s['warnings']) ? $s['warnings'] : array());
	}

	/** Why this site can't go to $target right now (empty = it can). */
	public static function blockers($target)
	{
		$out = array();

		if (!preg_match('/^(\d+)\.(\d+)\.(\d+)$/', $target, $m))
		{
			return array('That is not a Joomla version number.');
		}

		$tMajor = (int) $m[1];
		$cMajor = (int) JVERSION;

		if (!isset(self::$needs[$tMajor]))
		{
			return array('This connector does not know Joomla ' . $tMajor . ' yet. Update the connector first.');
		}

		if (version_compare($target, JVERSION, '<='))
		{
			$out[] = 'The site is already on Joomla ' . JVERSION . '.';
		}

		if ($tMajor > $cMajor + 1)
		{
			$out[] = 'Joomla ' . $cMajor . ' cannot jump straight to Joomla ' . $tMajor . '. Go to Joomla ' . ($cMajor + 1) . ' first.';
		}
		elseif ($tMajor === $cMajor + 1 && isset(self::$bridge[$cMajor]) && version_compare(JVERSION, self::$bridge[$cMajor], '<'))
		{
			$out[] = 'Update to the last Joomla ' . substr(self::$bridge[$cMajor], 0, -2) . ' release before moving to Joomla ' . $tMajor . '.';
		}

		$need = self::$needs[$tMajor];

		if (version_compare(PHP_VERSION, $need['php'], '<'))
		{
			$out[] = 'Joomla ' . $tMajor . ' needs PHP ' . $need['php'] . ' or newer. This site runs PHP ' . PHP_VERSION . '. Change the PHP version in the hosting control panel first.';
		}

		$st = WccSite::status();
		$db = $st['environment']['db'];

		if (isset($need[$db['type']]))
		{
			if (version_compare($db['version'], $need[$db['type']], '<'))
			{
				$names = array('mysql' => 'MySQL', 'mariadb' => 'MariaDB', 'postgresql' => 'PostgreSQL');
				$out[] = 'Joomla ' . $tMajor . ' needs ' . $names[$db['type']] . ' ' . $need[$db['type']] . ' or newer. This site runs ' . $db['version'] . '.';
			}
		}
		else
		{
			$out[] = 'Joomla ' . $tMajor . ' does not support this database type (' . $db['type'] . ').';
		}

		if (!$st['environment']['zip'])
		{
			$out[] = 'PHP on this server has no Zip support (ZipArchive), which is needed to unpack Joomla.';
		}

		if (!$st['environment']['curl'])
		{
			$out[] = 'PHP on this server has no cURL, which is needed to download Joomla.';
		}

		if (!$st['environment']['tmp_writable'])
		{
			$out[] = "Joomla's temp folder is missing or not writable.";
		}

		if (!$st['environment']['root_writable'])
		{
			$out[] = "The site's files are not writable by PHP, so new files can't be put in place.";
		}

		if ($st['environment']['disk_free_mb'] !== null && $st['environment']['disk_free_mb'] < 300)
		{
			$out[] = 'Less than 300 MB of disk space is free.';
		}

		// Joomla's finishing-up refuses to run when its own record of the installed version is missing
		$dbo = WccCore::db();
		$dbo->setQuery('SELECT ' . $dbo->quoteName('manifest_cache') . ' FROM ' . $dbo->quoteName('#__extensions') . ' WHERE ' . $dbo->quoteName('type') . ' = ' . $dbo->quote('file') . ' AND ' . $dbo->quoteName('element') . ' = ' . $dbo->quote('joomla'));
		$mc = json_decode((string) $dbo->loadResult(), true);

		if (!is_array($mc) || empty($mc['version']))
		{
			$out[] = "Joomla's own record of its version is missing. In the site's administrator go to Extensions, Manage, Discover/Manage, select Joomla's files and press Refresh Cache, then try again.";
		}

		if (!is_writable(dirname(__DIR__)))
		{
			$out[] = 'The connector folder (plugins/system/webculture) is not writable.';
		}

		return $out;
	}

	public static function prepare($in)
	{
		$target = isset($in['target']) ? trim((string) $in['target']) : '';
		$check  = !empty($in['check_only']);
		$block  = self::blockers($target);

		if ($block || $check)
		{
			return array('ok' => !$block, 'from' => JVERSION, 'target' => $target, 'blockers' => $block);
		}

		$existing = self::read();

		if ($existing && in_array($existing['phase'], array('extracting', 'extracted'), true))
		{
			throw new WccHttpError(409, 'wcc_upgrade_running', 'An upgrade to Joomla ' . $existing['target'] . ' is part-way through. Finish it first.');
		}

		$major    = (int) $target !== (int) JVERSION;
		$disabled = array();

		if ($major && (!isset($in['disable_plugins']) || $in['disable_plugins']))
		{
			$d        = WccSite::disableThirdPartyPlugins();
			$disabled = $d['disabled'];
		}

		$tmp = rtrim((string) WccCore::config('tmp_path', JPATH_ROOT . '/tmp'), '/');
		self::write(array(
			'key'      => WccCore::key(),
			'root'     => JPATH_ROOT,
			'from'     => JVERSION,
			'target'   => $target,
			'url'      => 'https://github.com/joomla/joomla-cms/releases/download/' . $target . '/Joomla_' . $target . '-Stable-Update_Package.zip',
			'zip'      => $tmp . '/wcc-joomla-' . $target . '-' . bin2hex(random_bytes(6)) . '.zip',
			'phase'    => 'prepared',
			'index'    => 0,
			'total'    => 0,
			'started'  => time(),
			'nonces'   => array(),
			'warnings' => array(),
		));
		WccCore::log('upgrade', 'Upgrade from Joomla ' . JVERSION . ' to ' . $target . ' started.');

		return array('ok' => true, 'from' => JVERSION, 'target' => $target, 'blockers' => array(), 'plugins_disabled' => $disabled, 'state' => self::publicState());
	}

	public static function download()
	{
		$s = self::read();

		if (!$s || !in_array($s['phase'], array('prepared', 'downloaded'), true))
		{
			throw new WccHttpError(409, 'wcc_upgrade_state', 'There is no upgrade waiting for its download.');
		}

		@set_time_limit(300);
		$fp = @fopen($s['zip'], 'wb');

		if (!$fp)
		{
			throw new WccHttpError(500, 'wcc_tmp', "Could not write to Joomla's temp folder.");
		}

		$ch = curl_init($s['url']);
		curl_setopt_array($ch, array(CURLOPT_FILE => $fp, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5, CURLOPT_TIMEOUT => 280, CURLOPT_CONNECTTIMEOUT => 20, CURLOPT_USERAGENT => 'WebCultureConnector/' . WccCore::VERSION, CURLOPT_FAILONERROR => true));
		$ok   = curl_exec($ch);
		$err  = curl_error($ch);
		$code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
		curl_close($ch);
		fclose($fp);

		if (!$ok || $code !== 200)
		{
			@unlink($s['zip']);
			throw new WccHttpError(502, 'wcc_download', 'Could not download Joomla ' . $s['target'] . ($code === 404 ? ': that version does not exist.' : ' (' . ($err ?: 'HTTP ' . $code) . ').'));
		}

		$zip = new \ZipArchive;

		if ($zip->open($s['zip']) !== true)
		{
			@unlink($s['zip']);
			throw new WccHttpError(502, 'wcc_download', 'The Joomla download was damaged. Try again.');
		}

		$manifest = (string) $zip->getFromName('administrator/manifests/files/joomla.xml');
		$total    = $zip->numFiles;
		$zip->close();

		if (!preg_match('#<version>\s*' . preg_quote($s['target'], '#') . '\s*</version>#', $manifest))
		{
			@unlink($s['zip']);
			throw new WccHttpError(502, 'wcc_download', 'The download is not Joomla ' . $s['target'] . '.');
		}

		$s['phase'] = 'downloaded';
		$s['total'] = $total;
		$s['index'] = 0;
		$s['bytes'] = (int) @filesize($s['zip']);
		self::write($s);

		return array('ok' => true, 'bytes' => $s['bytes'], 'files' => $total, 'extract_url' => WccSite::rootUrl() . '/plugins/system/webculture/extract.php', 'state' => self::publicState());
	}

	/** Runs under the NEW Joomla, once extract.php has put its files in place. */
	public static function finalise()
	{
		$s = self::read();

		if (!$s || $s['phase'] !== 'extracted')
		{
			throw new WccHttpError(409, 'wcc_upgrade_state', 'The new Joomla files are not all in place yet.');
		}

		if (version_compare(JVERSION, $s['target'], '!='))
		{
			throw new WccHttpError(409, 'wcc_upgrade_version', 'The site still reports Joomla ' . JVERSION . ', not ' . $s['target'] . '. Try again in a minute (the server may be caching old files).');
		}

		@set_time_limit(300);
		$app  = WccCore::app();
		$lang = method_exists($app, 'getLanguage') ? $app->getLanguage() : \Joomla\CMS\Factory::getLanguage();
		$lang->load('com_joomlaupdate', JPATH_ADMINISTRATOR);
		$lang->load('com_installer', JPATH_ADMINISTRATOR);
		$lang->load('lib_joomla', JPATH_ADMINISTRATOR);
		$errors = array();

		if (method_exists($app, 'bootComponent'))
		{
			$model = $app->bootComponent('com_joomlaupdate')->getMVCFactory()->createModel('Update', 'Administrator', array('ignore_request' => true));
		}
		else
		{
			\JModelLegacy::addIncludePath(JPATH_ADMINISTRATOR . '/components/com_joomlaupdate/models', 'JoomlaupdateModel');
			$model = \JModelLegacy::getInstance('Default', 'JoomlaupdateModel', array('ignore_request' => true));
		}

		if (!$model)
		{
			throw new WccHttpError(500, 'wcc_upgrade_model', "Joomla's updater could not be loaded.");
		}

		ob_start();

		try
		{
			if ($model->finaliseUpgrade() === false)
			{
				$errors[] = "Joomla's finishing-up step reported a failure.";
			}
		}
		catch (\Throwable $e)
		{
			$errors[] = $e->getMessage();
		}

		if (method_exists($model, 'getErrors'))
		{
			foreach ((array) $model->getErrors() as $e)
			{
				$errors[] = is_object($e) && method_exists($e, 'getMessage') ? $e->getMessage() : (string) $e;
			}
		}

		try
		{
			$model->cleanUp();
		}
		catch (\Throwable $e)
		{
			// tidy-up only
		}

		ob_end_clean();
		$errors = array_values(array_unique(array_filter($errors)));

		// keep the state when it failed, so the finishing-up can be run again once the cause is fixed
		if (!$errors)
		{
			@unlink($s['zip']);
			@unlink(self::stateFile());
		}

		WccSite::purgeCaches();
		$health = WccSite::health();
		$out    = array('ok' => !$errors, 'from' => $s['from'], 'to' => JVERSION, 'errors' => $errors, 'warnings' => isset($s['warnings']) ? $s['warnings'] : array(), 'health' => $health);
		WccCore::log('upgrade', 'Joomla ' . $s['from'] . ' → ' . JVERSION . ($errors ? ' finished with problems: ' . implode('; ', $errors) : ' finished.'), $out);

		return $out;
	}

	public static function cancel()
	{
		$s = self::read();

		if ($s && in_array($s['phase'], array('extracting', 'extracted'), true))
		{
			throw new WccHttpError(409, 'wcc_upgrade_running', 'New files are already being put in place, so this upgrade cannot be cancelled. Finish it, or restore the backup.');
		}

		if ($s)
		{
			@unlink($s['zip']);
			@unlink(self::stateFile());
			WccCore::log('upgrade', 'Upgrade to Joomla ' . $s['target'] . ' cancelled before any files changed.');
		}

		return array('ok' => true);
	}
}
