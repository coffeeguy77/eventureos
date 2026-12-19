<?php
/**
 * Web Culture Connector for Joomla 3.10, 4, 5 and 6.
 *
 * Answers signed requests from the Web Culture command centre at  index.php?wcc=/route
 * Headers: X-WCC-Timestamp, X-WCC-Nonce, X-WCC-Signature = hex HMAC-SHA256(key, ts \n nonce \n METHOD \n /webculture/v1/route \n body)
 */
defined('_JEXEC') or die;

use Joomla\CMS\Plugin\CMSPlugin;

class PlgSystemWebculture extends CMSPlugin
{
	public function onAfterInitialise()
	{
		$route = isset($_GET['wcc']) ? (string) $_GET['wcc'] : '';
		$login = isset($_GET['wcc_login']) ? (string) $_GET['wcc_login'] : '';

		$dl    = isset($_GET['wcc_dl']) ? (string) $_GET['wcc_dl'] : '';
		$probe = isset($_GET['wcc_probe']) ? (string) $_GET['wcc_probe'] : '';

		if ($route === '' && $login === '' && $dl === '' && $probe === '')
		{
			return;
		}

		require_once __DIR__ . '/lib/core.php';
		require_once __DIR__ . '/lib/site.php';
		require_once __DIR__ . '/lib/backup.php';
		require_once __DIR__ . '/lib/upgrade.php';
		require_once __DIR__ . '/lib/repair.php';
		require_once __DIR__ . '/lib/content.php';
		require_once __DIR__ . '/lib/seo.php';

		if ($probe !== '')
		{
			// the connector's own test load of a page: note the real error if it fails, then carry on as a normal visit
			if (preg_match('/^[a-f0-9]{32}$/', $probe))
			{
				WccRepair::watch($probe);
			}

			return;
		}

		if ($dl !== '')
		{
			WccBackup::serveDownload($dl);

			return;
		}

		if ($login !== '')
		{
			WccSite::signIn($login);

			return;
		}

		WccCore::serve($route);
	}

	/** Joomla caught an error while building a page. Only noted during the connector's own test load. */
	public function onError()
	{
		if (!empty($GLOBALS['wcc_probe']) && class_exists('WccRepair'))
		{
			WccRepair::caught(func_get_args());
		}
	}

	/** A cleared key in the plugin settings means "make me a new one". */
	public function onExtensionBeforeSave($context, $table, $isNew = false)
	{
		if ($context !== 'com_plugins.plugin' || !is_object($table) || $table->element !== 'webculture' || $table->folder !== 'system')
		{
			return true;
		}

		$p = json_decode((string) $table->params, true);
		$p = is_array($p) ? $p : array();

		if (empty($p['connection_key']) || !preg_match('/^wccj_[a-f0-9]{64}$/', $p['connection_key']))
		{
			$p['connection_key'] = 'wccj_' . bin2hex(random_bytes(32));
		}

		if (empty($p['data_token']))
		{
			$p['data_token'] = bin2hex(random_bytes(12));
		}

		$table->params = json_encode($p);

		return true;
	}
}
