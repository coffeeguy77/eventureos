<?php
/**
 * Pro Thais Massage: site template for Joomla 4, 5 and 6. Built by Web Culture.
 * The home page is the designed layout in partials/home.php; every other page shows its own content in the same frame.
 */
defined('_JEXEC') or die;

use Joomla\CMS\Factory;
use Joomla\CMS\Router\Route;
use Joomla\CMS\Uri\Uri;

require_once __DIR__ . '/partials/icons.php';

$app     = Factory::getApplication();
$input   = method_exists($app, 'getInput') ? $app->getInput() : $app->input;
$menu    = $app->getMenu();
$active  = $menu->getActive();
$default = $menu->getDefault($app->getLanguage()->getTag()) ?: $menu->getDefault();
$sameAs  = function ($key) use ($input, $active) {
	return (string) $input->getCmd($key, '') === (string) ($active->query[$key] ?? '');
};
// the home menu item itself (not an article opened from it)
$isHome  = $active && $default && (int) $active->id === (int) $default->id && $sameAs('option') && $sameAs('view') && (int) $input->getInt('id', 0) === (int) ($active->query['id'] ?? 0);
$e       = function ($s) {
	return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
};
$urlOf = function ($item) {
	if ($item->type === 'url')
	{
		return $item->link;
	}

	if ($item->type === 'alias')
	{
		return Route::_('index.php?Itemid=' . (int) $item->getParams()->get('aliasoptions'));
	}

	return Route::_('index.php?Itemid=' . (int) $item->id);
};

// the site's own main menu (the menu the home page belongs to), top level only
$nav = array();
$all = array();

if ($default)
{
	foreach ((array) $menu->getItems('menutype', $default->menutype) as $item)
	{
		if (in_array($item->type, array('separator', 'heading'), true) || !$item->getParams()->get('menu_show', 1))
		{
			continue;
		}

		$all[] = $item;

		if ((int) $item->level === 1 && (int) $item->id !== (int) $default->id && count($nav) < 6)
		{
			$nav[] = array('raw' => $urlOf($item), 'title' => $e($item->title), 'url' => $e($urlOf($item)), 'active' => $active && in_array((int) $item->id, array_map('intval', (array) $active->tree), true));
		}
	}
}

$home = Uri::base(true) . '/';
$find = function ($pattern) use ($all, $urlOf) {
	foreach ($all as $item)
	{
		if (preg_match($pattern, $item->title))
		{
			return $urlOf($item);
		}
	}

	return null;
};
$p       = $this->params;
$phone   = trim((string) $p->get('phone', '(02) 6156 4755'));
$tel     = 'tel:' . preg_replace('/[^0-9+]/', '', $phone);
$contact = $find('/contact|find us|location/i');
$treat   = $find('/treatment|massage|service/i');
$book    = trim((string) $p->get('book_url', '')) ?: ($find('/book|appointment/i') ?: $tel);
$pt      = array(
	'base'    => $e($this->baseurl . '/templates/' . $this->template),
	'home'    => $e($home),
	'nav'     => $nav,
	'book'    => $e($book),
	'phone'   => $e($phone),
	'tel'     => $e($tel),
	'suburb'  => $e($p->get('suburb', 'Griffith, Canberra')),
	'address' => $e($p->get('address', '10A Barker Street, Griffith ACT 2603')),
	'links'   => array(
		'treatments' => $e($treat ?: $home),
		'prices'     => $e($find('/price|package/i') ?: ($treat ?: $home)),
		'about'      => $e($find('/about/i') ?: $home),
		'gift'       => $e($find('/gift|voucher/i') ?: ($contact ?: $tel)),
		'contact'    => $e($contact ?: $tel),
	),
);
// the Book Now button already covers a menu item that goes to the same booking page
$pt['nav'] = array_values(array_filter($pt['nav'], function ($n) use ($book) {
	return $n['raw'] !== $book;
}));
$side  = !$isHome && $this->countModules('sidebar');
// a page that brings its own heading doesn't get the title band as well
$body  = (string) $this->getBuffer('component');

// shortcodes from extensions that are switched off would show as raw text: take them out
if (preg_match('/\[widgetkit[^\]]*\]/i', $body))
{
	$body = preg_replace('/(<p>\s*)?\[widgetkit[^\]]*\](\s*<\/p>)?/i', '', $body);
	$this->setBuffer($body, array('type' => 'component', 'name' => null, 'title' => null));
}

// a page left with nothing but its heading gets the matching designed block
$thin   = !$isHome && strpos($body, '<img') === false && strlen(trim(preg_replace('/\s+/', ' ', strip_tags(preg_replace('#<h[12][^>]*>.*?</h[12]>|<nav[^>]*>.*?</nav>|<ul class="pager[^>]*>.*?</ul>|<dl class="article-info[^>]*>.*?</dl>#si', '', $body))))) < 60;
$filler = !$thin || !$active ? '' : (preg_match('/service|treatment|massage/i', $active->title) ? 'treatments' : (preg_match('/gallery|photo/i', $active->title) ? 'gallery' : ''));
$title = $active && !$isHome && !preg_match('/<h1[\s>]|class="page-header"/', $body) ? $active->title : '';
$v     = '1.0.1';
?>
<!DOCTYPE html>
<html lang="<?php echo $this->language; ?>" dir="<?php echo $this->direction; ?>">
<head>
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<jdoc:include type="metas" />
	<link rel="preload" href="<?php echo $pt['base']; ?>/fonts/crimson-pro-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
	<link rel="stylesheet" href="<?php echo $pt['base']; ?>/css/template.css?v=<?php echo $v; ?>">
	<jdoc:include type="styles" />
	<jdoc:include type="scripts" />
</head>
<body class="site <?php echo $isHome ? 'is-home' : 'is-inner'; ?>">
<?php require __DIR__ . '/partials/header.php'; ?>
<main id="main">
<?php if ($isHome) : ?>
	<jdoc:include type="message" />
<?php require __DIR__ . '/partials/home.php'; ?>
<?php if ($this->countModules('home-bottom')) : ?>
	<div class="wrap below"><jdoc:include type="modules" name="home-bottom" style="html5" /></div>
<?php endif; ?>
<?php else : ?>
<?php if ($title !== '') : ?>
	<div class="page-head"><h1><?php echo $e($title); ?></h1></div>
<?php endif; ?>
	<jdoc:include type="message" />
<?php if ($this->countModules('top')) : ?>
	<div class="wrap" style="padding-top:2rem"><jdoc:include type="modules" name="top" style="html5" /></div>
<?php endif; ?>
	<div class="page wrap<?php echo $side ? ' has-side' : ''; ?>">
		<div class="content"><jdoc:include type="component" /></div>
<?php if ($side) : ?>
		<aside class="side"><jdoc:include type="modules" name="sidebar" style="html5" /></aside>
<?php endif; ?>
	</div>
<?php if ($filler !== '') : ?>
<?php if ($filler === 'treatments') { $pt['links']['treatments'] = $pt['links']['prices']; } // on the Services page itself, the cards lead on to the prices ?>
<?php require __DIR__ . '/partials/' . $filler . '.php'; ?>
<?php endif; ?>
<?php if ($this->countModules('bottom')) : ?>
	<div class="wrap below"><jdoc:include type="modules" name="bottom" style="html5" /></div>
<?php endif; ?>
<?php endif; ?>
</main>
<?php require __DIR__ . '/partials/footer.php'; ?>
<jdoc:include type="modules" name="debug" style="none" />
</body>
</html>
