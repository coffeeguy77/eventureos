<?php
/**
 * Web Culture Connector: puts a downloaded Joomla version's files in place.
 *
 * Runs on its own, WITHOUT loading Joomla, because Joomla's own files are being replaced while it works.
 * Only answers requests signed with the site's connection key, and only while an upgrade has been prepared.
 * Called repeatedly; each call works for a few seconds and reports how far it got.
 */
define('_WCC_EXTRACT', 1);
@ini_set('display_errors', '0');
error_reporting(0);

function wcc_out($status, $data)
{
	http_response_code($status);
	header('Content-Type: application/json; charset=utf-8');
	header('Cache-Control: no-store');
	echo json_encode($data);
	exit;
}

/** Joomla's own finishing-up script expects this helper from its extractor. */
if (!function_exists('clearFileInOPCache'))
{
	function clearFileInOPCache($file)
	{
		static $can = null;

		if ($can === null)
		{
			$can = function_exists('opcache_invalidate') && ini_get('opcache.enable') && (!ini_get('opcache.restrict_api') || stripos(realpath($_SERVER['SCRIPT_FILENAME']), ini_get('opcache.restrict_api')) === 0);
		}

		if ($can && strtolower(substr($file, -4)) === '.php')
		{
			return @opcache_invalidate($file, true);
		}

		return false;
	}
}

function wcc_save($file, $state)
{
	file_put_contents($file, "<?php\ndefined('_WCC_EXTRACT') or defined('_JEXEC') or die;\nreturn " . var_export($state, true) . ";\n", LOCK_EX);

	if (function_exists('opcache_invalidate'))
	{
		@opcache_invalidate($file, true);
	}
}

$stateFile = __DIR__ . '/upgrade-state.php';

if (!is_file($stateFile))
{
	wcc_out(404, array('code' => 'wcc_no_upgrade', 'message' => 'No upgrade has been prepared.'));
}

if (function_exists('opcache_invalidate'))
{
	@opcache_invalidate($stateFile, true);
}

$state = include $stateFile;

if (!is_array($state) || empty($state['key']))
{
	wcc_out(404, array('code' => 'wcc_no_upgrade', 'message' => 'No upgrade has been prepared.'));
}

/* ---- signature (same scheme as the rest of the connector) ---- */
$hdr = function ($n) {
	$k = 'HTTP_' . strtoupper(str_replace('-', '_', $n));

	return isset($_SERVER[$k]) ? (string) $_SERVER[$k] : '';
};
$body  = (string) file_get_contents('php://input');
$ts    = (int) $hdr('X-WCC-Timestamp');
$nonce = $hdr('X-WCC-Nonce');
$sig   = strtolower($hdr('X-WCC-Signature'));

if (!$sig || !$ts || abs(time() - $ts) > 300 || !preg_match('/^[A-Za-z0-9_-]{16,64}$/', $nonce))
{
	wcc_out(401, array('code' => 'wcc_stale', 'message' => 'Not authorised.'));
}

$expected = hash_hmac('sha256', $ts . "\n" . $nonce . "\nPOST\n/webculture/v1/upgrade/extract\n" . $body, $state['key']);

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST' || !hash_equals($expected, $sig))
{
	wcc_out(401, array('code' => 'wcc_signature', 'message' => 'Invalid signature.'));
}

$nonces = isset($state['nonces']) && is_array($state['nonces']) ? $state['nonces'] : array();

if (in_array($nonce, $nonces, true))
{
	wcc_out(401, array('code' => 'wcc_replay', 'message' => 'Nonce already used.'));
}

$nonces[]        = $nonce;
$state['nonces'] = array_slice($nonces, -50);

if (!in_array($state['phase'], array('downloaded', 'extracting', 'extracted'), true))
{
	wcc_out(409, array('code' => 'wcc_upgrade_state', 'message' => 'The Joomla package has not been downloaded yet.'));
}

$public = function ($s) {
	return array('from' => $s['from'], 'target' => $s['target'], 'phase' => $s['phase'], 'index' => (int) $s['index'], 'total' => (int) $s['total'], 'warnings' => isset($s['warnings']) ? $s['warnings'] : array());
};

if ($state['phase'] === 'extracted')
{
	wcc_save($stateFile, $state);
	wcc_out(200, array('done' => true, 'state' => $public($state)));
}

$in     = json_decode($body, true);
$budget = is_array($in) && isset($in['budget']) ? max(3, min(25, (int) $in['budget'])) : 12;
@set_time_limit($budget + 30);
@ignore_user_abort(true);
$deadline = microtime(true) + $budget;
$root     = rtrim($state['root'], '/');

/* ---- all files in place: clear out the old version's leftovers (Joomla's own list), then hand over to Joomla ---- */
if ((int) $state['index'] >= (int) $state['total'] && (int) $state['total'] > 0)
{
	$dir = $root . '/administrator/components/com_joomlaupdate';

	try
	{
		if ((int) $state['target'] >= 4 && is_file($dir . '/finalisation.php'))
		{
			define('_JOOMLA_UPDATE', 1);
			require_once $dir . '/finalisation.php';

			if (function_exists('finalizeUpdate'))
			{
				finalizeUpdate($root, $dir);
			}
		}
		elseif (is_file($dir . '/restore_finalisation.php'))
		{
			define('_AKEEBA_RESTORATION', 1);

			// Joomla 3's clean-up script expects two helpers from its own extractor: stand-ins that just delete
			if (!class_exists('AKFactory'))
			{
				class WccPostProc
				{
					public function unlink($file)
					{
						return @unlink($file);
					}
				}

				class AKFactory
				{
					public static function getPostProc()
					{
						return new WccPostProc;
					}
				}
			}

			if (!function_exists('recursive_remove_directory'))
			{
				function recursive_remove_directory($directory)
				{
					$directory = rtrim($directory, '/');

					if (!is_dir($directory) || is_link($directory))
					{
						return @unlink($directory);
					}

					foreach ((array) @scandir($directory) as $item)
					{
						if ($item !== '.' && $item !== '..')
						{
							recursive_remove_directory($directory . '/' . $item);
						}
					}

					return @rmdir($directory);
				}
			}

			require_once $dir . '/restore_finalisation.php';

			if (function_exists('finalizeRestore'))
			{
				finalizeRestore($root, $dir);
			}
		}
	}
	catch (\Throwable $e)
	{
		$state['warnings'][] = 'Clearing old files: ' . $e->getMessage();
	}

	if (function_exists('opcache_reset'))
	{
		@opcache_reset();
	}

	clearstatcache();
	$state['phase'] = 'extracted';
	wcc_save($stateFile, $state);
	wcc_out(200, array('done' => true, 'state' => $public($state)));
}

/* ---- put files in place ---- */
if (!class_exists('ZipArchive'))
{
	wcc_out(500, array('code' => 'wcc_zip', 'message' => 'PHP has no Zip support on this server.'));
}

$zip = new ZipArchive;

if ($zip->open($state['zip']) !== true)
{
	wcc_out(500, array('code' => 'wcc_zip', 'message' => 'The downloaded Joomla package could not be opened.'));
}

$state['phase'] = 'extracting';
$state['total'] = $zip->numFiles;
$i              = (int) $state['index'];
$failed         = null;

for (; $i < $state['total']; $i++)
{
	$name = $zip->getNameIndex($i);

	if ($name === false || $name === '' || $name[0] === '/' || strpos($name, '..') !== false || strpos($name, "\0") !== false)
	{
		continue;
	}

	$dest = $root . '/' . $name;

	if (substr($name, -1) === '/')
	{
		if (!is_dir($dest))
		{
			@mkdir($dest, 0755, true);
		}

		continue;
	}

	$dir = dirname($dest);

	if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir))
	{
		$failed = 'Could not create the folder ' . dirname($name);
		break;
	}

	$src = $zip->getStream($name);

	if (!$src)
	{
		$failed = 'Could not read ' . $name . ' from the package';
		break;
	}

	$tmp = $dest . '.wcc-new';
	$out = @fopen($tmp, 'wb');

	if (!$out)
	{
		fclose($src);
		$failed = 'Could not write ' . $name . ' (file permissions)';
		break;
	}

	stream_copy_to_stream($src, $out);
	fclose($src);
	fclose($out);

	if (!@rename($tmp, $dest))
	{
		@unlink($dest);

		if (!@rename($tmp, $dest))
		{
			@unlink($tmp);
			$failed = 'Could not replace ' . $name . ' (file permissions)';
			break;
		}
	}

	if (substr($name, -4) === '.php' && function_exists('opcache_invalidate'))
	{
		@opcache_invalidate($dest, true);
	}

	if (microtime(true) >= $deadline)
	{
		$i++;
		break;
	}
}

$zip->close();
$state['index'] = $i;
wcc_save($stateFile, $state);

if ($failed)
{
	wcc_out(500, array('code' => 'wcc_extract', 'message' => $failed . '. ' . $i . ' of ' . $state['total'] . ' files are in place; fix the problem and continue.', 'state' => $public($state)));
}

wcc_out(200, array('done' => false, 'state' => $public($state)));
