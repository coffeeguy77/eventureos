<?php
/**
 * Web Culture Connector: reading the site's pages (to rewrite or move them) and publishing pages written at Web Culture.
 * Works on Joomla 4, 5 and 6. Pages are saved through Joomla's own article and menu screens' code, as a Super User,
 * so they behave exactly like pages made by hand and can be edited in Joomla afterwards.
 */
defined('_JEXEC') or die;

use Joomla\CMS\Factory;

class WccContent
{
	private static function cut($s, $max = 30000)
	{
		$s = (string) $s;

		return strlen($s) > $max ? substr($s, 0, $max) . ' …[cut]' : $s;
	}

	public static function export()
	{
		$db  = WccCore::db();
		$q   = function ($n) use ($db) {
			return $db->quoteName($n);
		};
		$out = array('joomla' => JVERSION, 'site' => WccSite::rootUrl());

		$db->setQuery('SELECT ' . implode(',', array_map($q, array('id', 'title', 'alias', 'state', 'catid', 'introtext', 'fulltext', 'metadesc', 'hits', 'modified'))) . ' FROM ' . $q('#__content') . ' ORDER BY ' . $q('id'), 0, 400);
		$out['articles'] = array();

		foreach ((array) $db->loadAssocList() as $a)
		{
			$a['introtext'] = self::cut($a['introtext']);
			$a['fulltext']  = self::cut($a['fulltext']);
			$out['articles'][] = $a;
		}

		$db->setQuery('SELECT ' . implode(',', array_map($q, array('id', 'title', 'alias', 'path', 'published'))) . ' FROM ' . $q('#__categories') . ' WHERE ' . $q('extension') . ' = ' . $db->quote('com_content'));
		$out['categories'] = (array) $db->loadAssocList();

		$db->setQuery('SELECT ' . implode(',', array_map($q, array('id', 'menutype', 'title', 'alias', 'path', 'link', 'type', 'published', 'parent_id', 'level', 'home', 'lft'))) . ' FROM ' . $q('#__menu') . ' WHERE ' . $q('client_id') . ' = 0 AND ' . $q('id') . ' > 1 ORDER BY ' . $q('lft'), 0, 600);
		$out['menu'] = (array) $db->loadAssocList();

		$db->setQuery('SELECT ' . implode(',', array_map($q, array('id', 'title', 'module', 'position', 'published', 'content'))) . ' FROM ' . $q('#__modules') . ' WHERE ' . $q('client_id') . ' = 0 ORDER BY ' . $q('position') . ', ' . $q('ordering'), 0, 300);
		$out['modules'] = array();

		foreach ((array) $db->loadAssocList() as $m)
		{
			$m['content'] = self::cut($m['content'], 8000);
			$out['modules'][] = $m;
		}

		// page-builder style extensions keep their content in their own tables: include Widgetkit's, if it is there
		$out['widgetkit'] = array();
		$prefix           = $db->getPrefix();

		foreach ((array) $db->getTableList() as $t)
		{
			if (strpos($t, $prefix) === 0 && stripos($t, 'widgetkit') !== false)
			{
				try
				{
					$db->setQuery('SELECT * FROM ' . $q($t), 0, 200);
					$rows = array();

					foreach ((array) $db->loadAssocList() as $r)
					{
						foreach ($r as $k => $v)
						{
							$r[$k] = self::cut($v, 40000);
						}

						$rows[] = $r;
					}

					$out['widgetkit'][substr($t, strlen($prefix))] = $rows;
				}
				catch (\Throwable $e)
				{
					$out['widgetkit'][substr($t, strlen($prefix))] = 'unreadable: ' . $e->getMessage();
				}
			}
		}

		return $out;
	}

	private static function actAsSuperUser()
	{
		$app = WccCore::app();

		if (!method_exists('Joomla\CMS\Factory', 'getContainer') || !method_exists($app, 'bootComponent'))
		{
			throw new WccHttpError(409, 'wcc_content_version', 'Publishing pages needs Joomla 4 or newer.');
		}

		$db = WccCore::db();
		$db->setQuery('SELECT u.' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__users') . ' AS u INNER JOIN ' . $db->quoteName('#__user_usergroup_map') . ' AS m ON m.' . $db->quoteName('user_id') . ' = u.' . $db->quoteName('id')
			. ' WHERE m.' . $db->quoteName('group_id') . ' = 8 AND u.' . $db->quoteName('block') . ' = 0 ORDER BY u.' . $db->quoteName('id'), 0, 1);
		$id = (int) $db->loadResult();

		if (!$id)
		{
			throw new WccHttpError(409, 'wcc_content_user', 'This site has no Super User to save pages as.');
		}

		$app->loadIdentity(Factory::getContainer()->get('Joomla\CMS\User\UserFactoryInterface')->loadUserById($id));

		return $id;
	}

	/**
	 * Create or update pages. Each: alias, title, html, metadesc, menu_title, parent (alias of the menu item it sits under, or ''),
	 * hide (true = reachable by its address but not shown in menus). Matched by alias, so sending a page again updates it.
	 */
	public static function savePages($in)
	{
		@set_time_limit(280);
		$pages = isset($in['pages']) && is_array($in['pages']) ? $in['pages'] : array();

		if (!$pages || count($pages) > 40)
		{
			throw new WccHttpError(400, 'wcc_content_pages', 'Send between 1 and 40 pages.');
		}

		$app = WccCore::app();
		self::actAsSuperUser();

		// Joomla's article screen code expects to be told which component it is running in
		foreach (array('JPATH_COMPONENT' => JPATH_ADMINISTRATOR, 'JPATH_COMPONENT_ADMINISTRATOR' => JPATH_ADMINISTRATOR, 'JPATH_COMPONENT_SITE' => JPATH_ROOT) as $const => $base)
		{
			if (!defined($const))
			{
				define($const, $base . '/components/com_content');
			}
		}

		$db   = WccCore::db();
		$lang = $app->getLanguage();
		$lang->load('com_content', JPATH_ADMINISTRATOR);
		$lang->load('com_menus', JPATH_ADMINISTRATOR);
		$lang->load('lib_joomla', JPATH_ADMINISTRATOR);

		// the menu the home page is in, and the category the site's other pages use most
		$db->setQuery('SELECT ' . $db->quoteName('menutype') . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('home') . ' = 1 AND ' . $db->quoteName('client_id') . ' = 0 ORDER BY ' . $db->quoteName('language') . ' DESC', 0, 1);
		$menutype = (string) $db->loadResult();
		$db->setQuery('SELECT c.' . $db->quoteName('catid') . ' FROM ' . $db->quoteName('#__content') . ' AS c INNER JOIN ' . $db->quoteName('#__categories') . ' AS g ON g.' . $db->quoteName('id') . ' = c.' . $db->quoteName('catid')
			. ' WHERE c.' . $db->quoteName('state') . ' = 1 AND g.' . $db->quoteName('published') . ' = 1 GROUP BY c.' . $db->quoteName('catid') . ' ORDER BY COUNT(*) DESC', 0, 1);
		$catid = (int) $db->loadResult();

		if (!$catid)
		{
			$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__categories') . ' WHERE ' . $db->quoteName('extension') . ' = ' . $db->quote('com_content') . ' AND ' . $db->quoteName('published') . ' = 1 ORDER BY ' . $db->quoteName('id'), 0, 1);
			$catid = (int) $db->loadResult();
		}

		$db->setQuery('SELECT ' . $db->quoteName('extension_id') . ' FROM ' . $db->quoteName('#__extensions') . ' WHERE ' . $db->quoteName('type') . ' = ' . $db->quote('component') . ' AND ' . $db->quoteName('element') . ' = ' . $db->quote('com_content'));
		$component = (int) $db->loadResult();
		$results   = array();

		foreach ($pages as $p)
		{
			$alias = isset($p['alias']) ? strtolower(preg_replace('/[^a-z0-9-]/i', '', (string) $p['alias'])) : '';
			$title = isset($p['title']) ? trim((string) $p['title']) : '';
			$html  = isset($p['html']) ? (string) $p['html'] : '';

			if ($alias === '' || $title === '' || $html === '')
			{
				$results[] = array('alias' => $alias, 'ok' => false, 'error' => 'A page needs an alias, a title and content.');
				continue;
			}

			try
			{
				$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__content') . ' WHERE ' . $db->quoteName('alias') . ' = ' . $db->quote($alias) . ' ORDER BY ' . $db->quoteName('state') . ' DESC, ' . $db->quoteName('id'), 0, 1);
				$aid   = (int) $db->loadResult();
				$model = $app->bootComponent('com_content')->getMVCFactory()->createModel('Article', 'Administrator', array('ignore_request' => true));
				$data  = array('id' => $aid, 'title' => $title, 'alias' => $alias, 'articletext' => $html, 'state' => 1, 'catid' => $catid, 'language' => '*', 'access' => 1, 'featured' => 0,
					'metadesc' => isset($p['metadesc']) ? substr((string) $p['metadesc'], 0, 300) : '', 'metakey' => '', 'images' => array(), 'urls' => array(), 'metadata' => array(),
					'attribs' => array('show_title' => '0', 'show_category' => '0', 'show_author' => '0', 'show_create_date' => '0', 'show_modify_date' => '0', 'show_publish_date' => '0', 'show_item_navigation' => '0', 'show_hits' => '0', 'show_tags' => '0', 'info_block_show_title' => '0'));

				if (!$model->save($data))
				{
					throw new \RuntimeException((string) $model->getError());
				}

				$aid = $aid ?: (int) $model->getState('article.id');

				if (!$aid)
				{
					$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__content') . ' WHERE ' . $db->quoteName('alias') . ' = ' . $db->quote($alias) . ' ORDER BY ' . $db->quoteName('id') . ' DESC', 0, 1);
					$aid = (int) $db->loadResult();
				}

				// its menu item, so it gets a clean address
				$parentAlias = isset($p['parent']) ? strtolower(preg_replace('/[^a-z0-9-]/i', '', (string) $p['parent'])) : '';
				$parent      = 1;

				if ($parentAlias !== '')
				{
					$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('published') . ' = 1 AND ' . $db->quoteName('alias') . ' = ' . $db->quote($parentAlias) . ' ORDER BY ' . $db->quoteName('level'), 0, 1);
					$parent = (int) $db->loadResult() ?: 1;
				}

				$link = 'index.php?option=com_content&view=article&id=' . $aid;
				$db->setQuery('SELECT ' . $db->quoteName('id') . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('published') . ' >= 0 AND (' . $db->quoteName('link') . ' = ' . $db->quote($link)
					. ' OR (' . $db->quoteName('alias') . ' = ' . $db->quote($alias) . ' AND ' . $db->quoteName('parent_id') . ' = ' . $parent . '))', 0, 1);
				$mid   = (int) $db->loadResult();
				$mmod  = $app->bootComponent('com_menus')->getMVCFactory()->createModel('Item', 'Administrator', array('ignore_request' => true));
				$mdata = array('id' => $mid, 'menutype' => $menutype, 'title' => isset($p['menu_title']) && trim((string) $p['menu_title']) !== '' ? trim((string) $p['menu_title']) : $title, 'alias' => $alias, 'link' => $link, 'type' => 'component',
					'component_id' => $component, 'parent_id' => $parent, 'published' => 1, 'access' => 1, 'language' => '*', 'home' => 0, 'browserNav' => 0, 'template_style_id' => 0, 'client_id' => 0, 'note' => '',
					'params' => array('menu_show' => empty($p['hide']) ? 1 : 0, 'show_page_heading' => 0, 'menu-meta_description' => isset($p['metadesc']) ? substr((string) $p['metadesc'], 0, 300) : '', 'page_title' => isset($p['page_title']) ? (string) $p['page_title'] : ''));

				if (!$mid)
				{
					$mdata['menuordering'] = -2;
				}
				else
				{
					// a page that already has a menu item keeps its address, its place and its menu
					$db->setQuery('SELECT ' . implode(', ', array_map(array($db, 'quoteName'), array('alias', 'parent_id', 'menutype', 'title'))) . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('id') . ' = ' . (int) $mid);
					$had = $db->loadAssoc();

					if ($had)
					{
						$mdata['alias']     = $had['alias'];
						$mdata['parent_id'] = (int) $had['parent_id'];
						$mdata['menutype']  = $had['menutype'];

						if (!isset($p['menu_title']) || trim((string) $p['menu_title']) === '')
						{
							$mdata['title'] = $had['title'];
						}
					}
				}

				if (!$mmod->save($mdata))
				{
					throw new \RuntimeException('The page was saved but its menu item was not: ' . (string) $mmod->getError());
				}

				$mid = $mid ?: (int) $mmod->getState('item.id');
				$db->setQuery('SELECT ' . $db->quoteName('path') . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('id') . ' = ' . (int) $mid);
				$results[] = array('alias' => $alias, 'ok' => true, 'article' => $aid, 'menu' => $mid, 'url' => WccSite::rootUrl() . '/' . (string) $db->loadResult());
			}
			catch (\Throwable $e)
			{
				$results[] = array('alias' => $alias, 'ok' => false, 'error' => $e->getMessage());
			}
		}

		WccSite::purgeCaches();
		$good = count(array_filter($results, function ($r) {
			return $r['ok'];
		}));
		WccCore::log('content', $good . ' of ' . count($results) . ' page' . (count($results) === 1 ? '' : 's') . ' published from the command centre.', $results);

		return array('ok' => $good === count($results), 'pages' => $results, 'health' => WccSite::health());
	}

	/** Take menu items out of the menus (unpublish), by alias. Their pages stay in Joomla. */
	public static function hideMenu($in)
	{
		$aliases = array();

		foreach ((array) (isset($in['aliases']) ? $in['aliases'] : array()) as $a)
		{
			$a = strtolower(preg_replace('/[^a-z0-9-]/i', '', (string) $a));

			if ($a !== '')
			{
				$aliases[] = $a;
			}
		}

		if (!$aliases)
		{
			throw new WccHttpError(400, 'wcc_content_menu', 'Say which menu items.');
		}

		$db = WccCore::db();
		$in = implode(',', array_map(array($db, 'quote'), $aliases));
		$db->setQuery('SELECT ' . $db->quoteName('id') . ', ' . $db->quoteName('title') . ' FROM ' . $db->quoteName('#__menu') . ' WHERE ' . $db->quoteName('client_id') . ' = 0 AND ' . $db->quoteName('home') . ' = 0 AND ' . $db->quoteName('published') . ' = 1 AND ' . $db->quoteName('alias') . ' IN (' . $in . ')');
		$rows = (array) $db->loadObjectList();

		if ($rows)
		{
			$ids = array();

			foreach ($rows as $r)
			{
				$ids[] = (int) $r->id;
			}

			$db->setQuery('UPDATE ' . $db->quoteName('#__menu') . ' SET ' . $db->quoteName('published') . ' = 0 WHERE ' . $db->quoteName('id') . ' IN (' . implode(',', $ids) . ')');
			$db->execute();
			WccSite::purgeCaches();
			WccCore::log('content', 'Taken out of the menus: ' . implode(', ', array_map(function ($r) {
				return $r->title;
			}, $rows)));
		}

		return array('ok' => true, 'hidden' => array_map(function ($r) {
			return $r->title;
		}, $rows));
	}
}
