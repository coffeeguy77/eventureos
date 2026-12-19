<?php
/**
 * Web Culture Connector: install script. Makes the connection key and switches the plugin on.
 */
defined('_JEXEC') or die;

use Joomla\CMS\Factory;

class PlgSystemWebcultureInstallerScript
{
	public function preflight($type, $parent)
	{
		if (version_compare(PHP_VERSION, '7.0.0', '<'))
		{
			Factory::getApplication()->enqueueMessage('The Web Culture Connector needs PHP 7.0 or newer.', 'error');

			return false;
		}

		return true;
	}

	public function postflight($type, $parent)
	{
		if ($type === 'uninstall')
		{
			return true;
		}

		try
		{
			$db = Factory::getDbo();
			$db->setQuery('SELECT ' . $db->quoteName('extension_id') . ', ' . $db->quoteName('params') . ' FROM ' . $db->quoteName('#__extensions')
				. ' WHERE ' . $db->quoteName('type') . ' = ' . $db->quote('plugin') . ' AND ' . $db->quoteName('folder') . ' = ' . $db->quote('system')
				. ' AND ' . $db->quoteName('element') . ' = ' . $db->quote('webculture'));
			$row = $db->loadObject();

			if (!$row)
			{
				return true;
			}

			$p = json_decode((string) $row->params, true);
			$p = is_array($p) ? $p : array();

			if (empty($p['connection_key']))
			{
				$p['connection_key'] = 'wccj_' . bin2hex(random_bytes(32));
			}

			if (empty($p['data_token']))
			{
				$p['data_token'] = bin2hex(random_bytes(12));
			}

			if (!isset($p['support_login']))
			{
				$p['support_login'] = '1';
			}

			$db->setQuery('UPDATE ' . $db->quoteName('#__extensions') . ' SET ' . $db->quoteName('enabled') . ' = 1, ' . $db->quoteName('params') . ' = ' . $db->quote(json_encode($p))
				. ' WHERE ' . $db->quoteName('extension_id') . ' = ' . (int) $row->extension_id);
			$db->execute();

			Factory::getApplication()->enqueueMessage('Web Culture Connector is on. To get the connection key, open Plugins, then System - Web Culture Connector.');
		}
		catch (\Exception $e)
		{
			Factory::getApplication()->enqueueMessage('Web Culture Connector installed, but could not be switched on: ' . $e->getMessage(), 'warning');
		}

		return true;
	}
}
