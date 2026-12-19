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

		if ($route === '' && $login === '' && $dl === '')
		{
			return;
		}

		require_once __DIR__ . '/lib/core.php';
		require_once __DIR__ . '/lib/site.php';
		require_once __DIR__ . '/lib/backup.php';
		require_once __DIR__ . '/lib/upgrade.php';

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
