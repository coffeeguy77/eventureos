<?php
/**
 * Web Culture Connector: search set-up. Reads the site's redirects and the addresses visitors could not find, adds
 * redirects through Joomla's own Redirects screen, and writes the small files search engines and AI assistants read.
 */
defined('_JEXEC') or die;

class WccSeo
{
	/** The only files the command centre may write, all at the top of the site. */
	private static $files = array('llms.txt', 'sitemap.xml', 'robots.txt');

	private static function pluginOn()
	{
		$db = WccCore::db();
		$db->setQuery('SELECT ' . $db->quoteName('enabled') . ' FROM ' . $db->quoteName('#__extensions') . ' WHERE ' . $db->quoteName('type') . ' = ' . $db->quote('plugin')
			. ' AND ' . $db->quoteName('folder') . ' = ' . $db->quote('system') . ' AND ' . $db->quoteName('element') . ' = ' . $db->quote('redirect'), 0, 1);

		return (int) $db->loadResult() === 1;
	}

	/** Redirects already on the site, the not-found addresses Joomla has collected, and the search files. */
	public static function read()
	{
		$db   = WccCore::db();
		$rows = array();

		try
		{
			$db->setQuery('SELECT ' . implode(', ', array_map(array($db, 'quoteName'), array('old_url', 'new_url', 'hits', 'published', 'header')))
				. ' FROM ' . $db->quoteName('#__redirect_links') . ' ORDER BY ' . $db->quoteName('hits') . ' DESC', 0, 400);
			$rows = (array) $db->loadAssocList();
		}
		catch (\Throwable $e)
		{
			$rows = array();
		}

		$files = array();

		foreach (self::$files as $name)
		{
			$path         = JPATH_ROOT . '/' . $name;
			$files[$name] = is_file($path) ? substr((string) @file_get_contents($path), 0, 6000) : null;
		}

		return array('ok' => true, 'site' => WccSite::rootUrl(), 'redirect_plugin' => self::pluginOn(), 'sef' => (int) WccCore::config('sef', 0), 'sef_rewrite' => (int) WccCore::config('sef_rewrite', 0),
			'links' => $rows, 'files' => $files);
	}

	/** Add or update redirects (old address → new address) and write the search files. */
	public static function apply($in)
	{
		$db    = WccCore::db();
		$root  = WccSite::rootUrl();
		$now   = gmdate('Y-m-d H:i:s');
		$done  = array();
		$wrote = array();

		foreach ((array) (isset($in['redirects']) ? $in['redirects'] : array()) as $r)
		{
			$from = isset($r['from']) ? trim((string) $r['from']) : '';
			$to   = isset($r['to']) ? trim((string) $r['to']) : '';

			if ($from === '' || $to === '' || $from[0] !== '/' || !preg_match('#^(/|https://)#', $to) || strlen($from) > 400 || strlen($to) > 400 || count($done) >= 200)
			{
				continue;
			}

			$old = $root . $from;
			$new = $to[0] === '/' ? $root . $to : $to;

			// both ways Joomla may have recorded the address: in full, and from the site root
			foreach (array($old, ltrim($from, '/')) as $key)
			{
				$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__redirect_links') . ' WHERE ' . $db->quoteName('old_url') . ' = ' . $db->quote($key), 0, 1);
				$id = (int) $db->loadResult();

				if ($id)
				{
					$db->setQuery('UPDATE ' . $db->quoteName('#__redirect_links') . ' SET ' . $db->quoteName('new_url') . ' = ' . $db->quote($new) . ', ' . $db->quoteName('published') . ' = 1, '
						. $db->quoteName('header') . ' = 301, ' . $db->quoteName('modified_date') . ' = ' . $db->quote($now) . ' WHERE ' . $db->quoteName('id') . ' = ' . $id);
					$db->execute();
				}
				elseif ($key === $old)
				{
					$cols = array('old_url', 'new_url', 'referer', 'comment', 'hits', 'published', 'created_date', 'modified_date', 'header');
					$vals = array($db->quote($old), $db->quote($new), $db->quote(''), $db->quote('Web Culture'), 0, 1, $db->quote($now), $db->quote($now), 301);
					$db->setQuery('INSERT INTO ' . $db->quoteName('#__redirect_links') . ' (' . implode(', ', array_map(array($db, 'quoteName'), $cols)) . ') VALUES (' . implode(', ', $vals) . ')');
					$db->execute();
				}
			}

			$done[] = $from;
		}

		if ($done && !self::pluginOn())
		{
			$db->setQuery('UPDATE ' . $db->quoteName('#__extensions') . ' SET ' . $db->quoteName('enabled') . ' = 1 WHERE ' . $db->quoteName('type') . ' = ' . $db->quote('plugin')
				. ' AND ' . $db->quoteName('folder') . ' = ' . $db->quote('system') . ' AND ' . $db->quoteName('element') . ' = ' . $db->quote('redirect'));
			$db->execute();
		}

		foreach ((array) (isset($in['files']) ? $in['files'] : array()) as $name => $content)
		{
			if (!in_array($name, self::$files, true) || !is_string($content) || $content === '' || strlen($content) > 200000)
			{
				continue;
			}

			$path = JPATH_ROOT . '/' . $name;

			// keep the site's own copy the first time, so it can be put back
			if (is_file($path) && !is_file($path . '.before-webculture'))
			{
				@copy($path, $path . '.before-webculture');
			}

			if (@file_put_contents($path, $content) !== false)
			{
				$wrote[] = $name;
			}
		}

		WccSite::purgeCaches();
		WccCore::log('seo', count($done) . ' redirect' . (count($done) === 1 ? '' : 's') . ' set and ' . count($wrote) . ' search file' . (count($wrote) === 1 ? '' : 's') . ' written from the command centre.', array('redirects' => $done, 'files' => $wrote));

		return array('ok' => true, 'redirects' => $done, 'files' => $wrote, 'redirect_plugin' => self::pluginOn(), 'health' => WccSite::health());
	}
}
