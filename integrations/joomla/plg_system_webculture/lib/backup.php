<?php
/**
 * Web Culture Connector: on-server backups (database + files), built a few seconds at a time so big sites don't time out.
 * Kept in the connector's private folder; the newest three are kept.
 */
defined('_JEXEC') or die;

class WccBackup
{
	const KEEP       = 3;
	const BUDGET     = 15;
	const PART_BYTES = 209715200; // start a new zip after ~200 MB
	const STEP_BYTES = 62914560;  // add ~60 MB of files per call

	private static function base()
	{
		$d = WccCore::dataDir() . '/backups';

		if (!is_dir($d))
		{
			@mkdir($d, 0755, true);
		}

		return $d;
	}

	private static function folder($id)
	{
		if (!preg_match('/^[0-9]{8}-[0-9]{6}-[a-f0-9]{6}$/', (string) $id))
		{
			throw new WccHttpError(400, 'wcc_backup_id', 'Unknown backup.');
		}

		return self::base() . '/' . $id;
	}

	private static function load($id)
	{
		$s = WccCore::readJson(self::folder($id) . '/state.json', null);

		if (!$s)
		{
			throw new WccHttpError(404, 'wcc_backup_id', 'Unknown backup.');
		}

		return $s;
	}

	private static function pub($s)
	{
		$folder = self::base() . '/' . $s['id'];
		$bytes  = 0;
		$parts  = array();

		foreach ((array) $s['parts'] as $p)
		{
			$b       = (int) @filesize($folder . '/' . $p);
			$bytes  += $b;
			$parts[] = array('name' => $p, 'bytes' => $b);
		}

		return array('id' => $s['id'], 'label' => $s['label'], 'scope' => $s['scope'], 'created' => $s['created'], 'joomla' => $s['joomla'], 'phase' => $s['phase'], 'done' => $s['phase'] === 'done',
			'progress' => array('tables' => count($s['tables']), 'table' => $s['table_i'], 'files' => $s['files_total'], 'file' => $s['file_i']),
			'bytes' => $bytes, 'parts' => $parts, 'warnings' => $s['warnings']);
	}

	public static function start($label, $scope)
	{
		$scope = $scope === 'db' ? 'db' : 'full';
		$id    = gmdate('Ymd-His') . '-' . bin2hex(random_bytes(3));
		$dir   = self::base() . '/' . $id;

		if (!@mkdir($dir, 0755, true))
		{
			throw new WccHttpError(500, 'wcc_backup_dir', 'Could not create the backup folder (file permissions).');
		}

		$db     = WccCore::db();
		$type   = method_exists($db, 'getServerType') ? $db->getServerType() : $db->getName();
		$tables = array();
		$warn   = array();

		if ($type === 'mysql')
		{
			$prefix = $db->getPrefix();

			foreach ((array) $db->getTableList() as $t)
			{
				if (strpos($t, $prefix) === 0)
				{
					$tables[] = $t;
				}
			}
		}
		else
		{
			$warn[] = 'The database was not backed up: only MySQL and MariaDB are supported.';
		}

		$s = array('id' => $id, 'label' => substr(trim((string) $label), 0, 120), 'scope' => $scope, 'created' => time(), 'joomla' => JVERSION, 'phase' => $tables ? 'db' : ($scope === 'db' ? 'done' : 'list'),
			'tables' => $tables, 'table_i' => 0, 'row' => 0, 'files_total' => 0, 'file_i' => 0, 'list_pos' => 0, 'part' => 1, 'parts' => $tables ? array('database.sql') : array(), 'warnings' => $warn);
		WccCore::writeJson($dir . '/state.json', $s);

		return self::step($id);
	}

	public static function step($id)
	{
		$dir = self::folder($id);
		$s   = self::load($id);
		@set_time_limit(120);
		@ignore_user_abort(true);
		$deadline = microtime(true) + self::BUDGET;

		if ($s['phase'] === 'db')
		{
			self::dumpDb($s, $dir, $deadline);

			if ($s['table_i'] >= count($s['tables']))
			{
				$s['phase'] = $s['scope'] === 'db' ? 'done' : 'list';
			}
		}
		elseif ($s['phase'] === 'list')
		{
			self::listFiles($s, $dir);
			$s['phase'] = 'zip';
		}
		elseif ($s['phase'] === 'zip')
		{
			self::zipFiles($s, $dir);

			if ($s['file_i'] >= $s['files_total'])
			{
				$s['phase'] = 'done';
			}
		}

		if ($s['phase'] === 'done' && empty($s['finished']))
		{
			$s['finished'] = time();
			@unlink($dir . '/files.list');
			WccCore::writeJson($dir . '/state.json', $s);
			$p = self::pub($s);
			WccCore::log('backup', 'Backup made' . ($s['label'] ? ' (' . $s['label'] . ')' : '') . ': ' . round($p['bytes'] / 1048576) . ' MB.');
			self::prune();

			return $p;
		}

		WccCore::writeJson($dir . '/state.json', $s);

		return self::pub($s);
	}

	private static function dumpDb(&$s, $dir, $deadline)
	{
		$db = WccCore::db();
		$fp = fopen($dir . '/database.sql', 'ab');

		if ($s['table_i'] === 0 && $s['row'] === 0)
		{
			fwrite($fp, "-- Web Culture Connector backup, Joomla " . JVERSION . ", " . gmdate('c') . "\nSET FOREIGN_KEY_CHECKS=0;\nSET NAMES utf8mb4;\n");
		}

		while ($s['table_i'] < count($s['tables']) && microtime(true) < $deadline)
		{
			$t = $s['tables'][$s['table_i']];
			$q = $db->quoteName($t);

			if ($s['row'] === 0)
			{
				$db->setQuery('SHOW CREATE TABLE ' . $q);
				$row = $db->loadRow();
				fwrite($fp, "DROP TABLE IF EXISTS " . $q . ";\n" . str_replace(array("\r", "\n"), ' ', (string) $row[1]) . ";\n");
			}

			// sessions are throwaway: keep the table, skip the rows
			$skipRows = (bool) preg_match('/_session$/', $t);

			while (!$skipRows && microtime(true) < $deadline)
			{
				$db->setQuery('SELECT * FROM ' . $q, (int) $s['row'], 400);
				$rows = (array) $db->loadAssocList();

				if (!$rows)
				{
					break;
				}

				$lines = array();

				foreach ($rows as $r)
				{
					$vals = array();

					foreach ($r as $v)
					{
						$vals[] = $v === null ? 'NULL' : $db->quote((string) $v);
					}

					$lines[] = '(' . implode(',', $vals) . ')';
				}

				fwrite($fp, 'INSERT INTO ' . $q . ' VALUES ' . implode(',', $lines) . ";\n");
				$s['row'] += count($rows);

				if (count($rows) < 400)
				{
					$rows = array();
					break;
				}
			}

			if ($skipRows || empty($rows))
			{
				$s['table_i']++;
				$s['row'] = 0;
			}
		}

		if ($s['table_i'] >= count($s['tables']))
		{
			fwrite($fp, "SET FOREIGN_KEY_CHECKS=1;\n");
		}

		fclose($fp);
	}

	private static function skip($rel)
	{
		return (bool) preg_match('#^(administrator/wcc-[a-f0-9]+|tmp|cache|administrator/cache|administrator/logs|logs|administrator/components/com_akeeba/backup|administrator/components/com_akeebabackup/backup)(/|$)#', $rel)
			|| (bool) preg_match('#\.(jpa|jps|wcc-new)$#i', $rel) || (bool) preg_match('#(^|/)(error_log|\.git)(/|$)#', $rel);
	}

	private static function listFiles(&$s, $dir)
	{
		$fp    = fopen($dir . '/files.list', 'wb');
		$count = 0;
		$stack = array('');

		while ($stack)
		{
			$rel = array_pop($stack);
			$abs = JPATH_ROOT . ($rel === '' ? '' : '/' . $rel);

			foreach ((array) @scandir($abs) as $f)
			{
				if ($f === '.' || $f === '..')
				{
					continue;
				}

				$r = $rel === '' ? $f : $rel . '/' . $f;
				$a = JPATH_ROOT . '/' . $r;

				if (self::skip($r) || is_link($a))
				{
					continue;
				}

				if (is_dir($a))
				{
					$stack[] = $r;
				}
				elseif (is_file($a) && is_readable($a))
				{
					if (filesize($a) > 536870912)
					{
						$s['warnings'][] = 'Left out (over 512 MB): ' . $r;
						continue;
					}

					fwrite($fp, $r . "\n");
					$count++;
				}
			}
		}

		fclose($fp);
		$s['files_total'] = $count;
		$s['file_i']      = 0;
		$s['list_pos']    = 0;
	}

	private static function zipFiles(&$s, $dir)
	{
		$name = sprintf('files-%03d.zip', $s['part']);
		$zip  = new \ZipArchive;

		if ($zip->open($dir . '/' . $name, \ZipArchive::CREATE) !== true)
		{
			throw new WccHttpError(500, 'wcc_backup_zip', 'Could not write the backup zip.');
		}

		if (!in_array($name, $s['parts'], true))
		{
			$s['parts'][] = $name;
		}

		$fp = fopen($dir . '/files.list', 'rb');
		fseek($fp, (int) $s['list_pos']);
		$bytes = 0;
		$n     = 0;

		while ($bytes < self::STEP_BYTES && $n < 1500 && ($line = fgets($fp)) !== false)
		{
			$rel = rtrim($line, "\n");
			$abs = JPATH_ROOT . '/' . $rel;

			if ($rel !== '' && is_file($abs) && is_readable($abs))
			{
				$zip->addFile($abs, $rel);
				$bytes += (int) filesize($abs);
			}

			$n++;
			$s['file_i']++;
		}

		$s['list_pos'] = ftell($fp);
		$eof           = feof($fp) || $s['file_i'] >= $s['files_total'];
		fclose($fp);
		$zip->close();
		clearstatcache();

		if ($eof)
		{
			$s['file_i'] = $s['files_total'];
		}
		elseif ((int) @filesize($dir . '/' . $name) > self::PART_BYTES)
		{
			$s['part']++;
		}
	}

	public static function all()
	{
		$out = array();

		foreach ((array) @scandir(self::base(), SCANDIR_SORT_DESCENDING) as $f)
		{
			if (preg_match('/^[0-9]{8}-[0-9]{6}-[a-f0-9]{6}$/', $f))
			{
				$s = WccCore::readJson(self::base() . '/' . $f . '/state.json', null);

				if ($s)
				{
					$out[] = self::pub($s);
				}
			}
		}

		return $out;
	}

	private static function prune()
	{
		$done = array_values(array_filter(self::all(), function ($b) {
			return $b['done'];
		}));

		foreach (array_slice($done, self::KEEP) as $b)
		{
			self::rrmdir(self::base() . '/' . $b['id']);
		}
	}

	public static function delete($id)
	{
		self::rrmdir(self::folder($id));
		WccCore::log('backup', 'Backup ' . $id . ' deleted.');

		return array('ok' => true);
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

	/** A single-use link (10 minutes) to download one part of a backup in a browser. */
	public static function downloadLink($id, $part)
	{
		$s = self::load($id);

		if (!in_array($part, (array) $s['parts'], true))
		{
			throw new WccHttpError(404, 'wcc_backup_part', 'That backup file does not exist.');
		}

		$token = bin2hex(random_bytes(32));
		$file  = WccCore::dataDir() . '/downloads.json';
		$all   = WccCore::readJson($file);

		foreach ($all as $h => $d)
		{
			if ($d['expires'] < time())
			{
				unset($all[$h]);
			}
		}

		$all[hash('sha256', $token)] = array('expires' => time() + 600, 'id' => $id, 'part' => $part);
		WccCore::writeJson($file, $all);

		return array('url' => WccSite::rootUrl() . '/index.php?wcc_dl=' . $token, 'expires_in' => 600);
	}

	public static function serveDownload($token)
	{
		$file = WccCore::dataDir() . '/downloads.json';
		$all  = WccCore::readJson($file);
		$hash = hash('sha256', (string) $token);

		if (!preg_match('/^[a-f0-9]{64}$/', (string) $token) || !isset($all[$hash]) || $all[$hash]['expires'] < time())
		{
			header('Content-Type: text/plain; charset=utf-8', true, 403);
			echo 'This download link has expired or was already used.';
			exit;
		}

		$d = $all[$hash];
		unset($all[$hash]);
		WccCore::writeJson($file, $all);
		$path = self::folder($d['id']) . '/' . basename($d['part']);

		if (!is_file($path))
		{
			header('Content-Type: text/plain; charset=utf-8', true, 404);
			echo 'That backup file no longer exists.';
			exit;
		}

		while (ob_get_level() > 0)
		{
			@ob_end_clean();
		}

		@set_time_limit(0);
		header('Content-Type: application/octet-stream');
		header('Content-Disposition: attachment; filename="' . $d['id'] . '-' . basename($d['part']) . '"');
		header('Content-Length: ' . filesize($path));
		header('Cache-Control: no-store');
		readfile($path);
		exit;
	}
}
