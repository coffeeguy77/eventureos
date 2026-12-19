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

// the site's own main menu (the menu the home page belongs to): top level, each with its sub-pages
$nav  = array();
$all  = array();
$kids = array();

foreach ((array) $menu->getMenu() as $item)
{
	if (in_array($item->type, array('separator', 'heading'), true))
	{
		continue;
	}

	// every menu's pages can be linked to by name (Contact often sits in a hidden menu)
	$all[] = $item;
}

if ($default)
{
	foreach ((array) $menu->getItems('menutype', $default->menutype) as $item)
	{
		if (in_array($item->type, array('separator', 'heading'), true) || !$item->getParams()->get('menu_show', 1) || preg_match('/gallery/i', $item->title))
		{
			continue;
		}

		$row = array('raw' => $urlOf($item), 'title' => $e($item->title), 'url' => $e($urlOf($item)), 'active' => $active && in_array((int) $item->id, array_map('intval', (array) $active->tree), true), 'id' => (int) $item->id, 'children' => array());

		if ((int) $item->level === 1 && (int) $item->id !== (int) $default->id && count($nav) < 6)
		{
			$nav[(int) $item->id] = $row;
		}
		elseif ((int) $item->level === 2 && !preg_match('/^best /i', $item->title))
		{
			$kids[(int) $item->parent_id][] = $row;
		}
	}

	foreach ($kids as $pid => $rows)
	{
		if (isset($nav[$pid]))
		{
			$nav[$pid]['children'] = $rows;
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
$treat   = $find('/^services$|^treatments$/i') ?: $find('/treatment|service/i');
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
array_unshift($pt['nav'], array('raw' => $home, 'title' => 'Home', 'url' => $e($home), 'active' => $isHome, 'children' => array()));

// the Book Now button already covers a menu item that goes to the same booking page
$pt['nav'] = array_values(array_filter($pt['nav'], function ($n) use ($book) {
	return $n['raw'] !== $book;
}));

// Contact belongs in the menu even when the site keeps that page in a hidden menu
if ($contact && !array_filter($pt['nav'], function ($n) use ($contact) {
	return $n['raw'] === $contact;
}))
{
	$pt['nav'][] = array('raw' => $contact, 'title' => 'Contact', 'url' => $e($contact), 'active' => $active && $urlOf($active) === $contact, 'children' => array());
}

// each treatment card goes to that treatment's own page when the site has one
$pt['treat'] = array();

foreach (array('traditional-thai' => '/traditional|^thai massage/i', 'remedial' => '/remedial/i', 'aromatherapy' => '/aroma/i', 'deep-tissue' => '/deep tissue/i', 'royal-thai' => '/royal/i', 'foot-reflexology' => '/foot|reflex/i') as $key => $pattern)
{
	$pt['treat'][$key] = $e($find($pattern) ?: ($find('/price|package/i') ?: ($treat ?: $home)));
}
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
$landing = strpos($body, 'class="pt-landing') !== false;

// a designed page has its own main heading: drop Joomla's hidden duplicate so there is one h1
if ($landing && preg_match('#<div class="page-header">.*?</div>#s', $body))
{
	$body = preg_replace('#<div class="page-header">.*?</div>#s', '', $body, 1);
	$this->setBuffer($body, array('type' => 'component', 'name' => null, 'title' => null));
}
$thin   = !$isHome && !$landing && strpos($body, '<img') === false && strlen(trim(preg_replace('/\s+/', ' ', strip_tags(preg_replace('#<h[12][^>]*>.*?</h[12]>|<nav[^>]*>.*?</nav>|<ul class="pager[^>]*>.*?</ul>|<dl class="article-info[^>]*>.*?</dl>#si', '', $body))))) < 60;
$filler = !$thin || !$active ? '' : (preg_match('/service|treatment|massage/i', $active->title) ? 'treatments' : '');

// the gallery is gone: its old address goes to the home page
if ($active && !$isHome && preg_match('/gallery/i', $active->title))
{
	$app->redirect($home, 301);
}
$title = $active && !$isHome && !$landing && !preg_match('/<h1[\s>]|class="page-header"/', $body) ? $active->title : '';
$v     = '2.0.1';
?>
<?php
/* ---------- search engines and AI assistants: one address per page, clean titles, business details ---------- */
$site  = rtrim(Uri::root(), '/');
$path  = '/' . trim(preg_replace('#^' . preg_quote(Uri::root(true), '#') . '#', '', Uri::getInstance()->getPath()), '/');
$path  = preg_replace('#^/index\.php(/|$)#', '/', $path);
$canon = $site . ($isHome || $path === '/home' ? '/' : rtrim($path, '/'));

foreach (array_keys((array) $this->_links) as $href)
{
	if (isset($this->_links[$href]['relation']) && $this->_links[$href]['relation'] === 'canonical')
	{
		unset($this->_links[$href]);
	}
}

$this->addHeadLink($canon, 'canonical');
$this->setGenerator('');

if ($isHome)
{
	$this->setTitle('Thai Massage Canberra | Pro Thais Massage, Griffith');
	$this->setDescription('Traditional Thai, remedial, deep tissue and aromatherapy massage at the Griffith shops, Canberra. Health fund rebates on remedial massage. Book online or call ' . $phone . '.');
}
else
{
	// the site name is added to every title; drop it where the title already names the business
	$t = (string) $this->getTitle();

	if (substr_count($t, 'Pro Thais Massage') > 1)
	{
		$this->setTitle(preg_replace('/\s+[-|]\s+Pro Thais Massage\s*$/', '', $t));
	}
}

$ptTitle = htmlspecialchars_decode((string) $this->getTitle(), ENT_QUOTES);
$ptDesc  = (string) $this->getDescription();
$ptImg   = $site . '/templates/' . $this->template . '/images/hero.jpg';
$this->setMetaData('og:type', $isHome ? 'website' : 'article', 'property');
$this->setMetaData('og:site_name', 'Pro Thais Massage', 'property');
$this->setMetaData('og:locale', 'en_AU', 'property');
$this->setMetaData('og:title', $ptTitle, 'property');
$this->setMetaData('og:description', $ptDesc, 'property');
$this->setMetaData('og:url', $canon, 'property');
$this->setMetaData('og:image', $ptImg, 'property');
$this->setMetaData('twitter:card', 'summary_large_image');

$ptBiz = array(
	'@context' => 'https://schema.org',
	'@type' => 'HealthAndBeautyBusiness',
	'@id' => $site . '/#business',
	'name' => 'Pro Thais Massage',
	'description' => 'Specialist Thai massage in Griffith, Canberra: traditional Thai, remedial, deep tissue, aromatherapy and foot reflexology massage.',
	'url' => $site . '/',
	'telephone' => '+61 2 6156 4755',
	'email' => 'prothaismassage@gmail.com',
	'image' => $ptImg,
	'logo' => $site . '/templates/' . $this->template . '/images/logo.png',
	'priceRange' => '$58-$195',
	'address' => array('@type' => 'PostalAddress', 'streetAddress' => '10A Barker Street', 'addressLocality' => 'Griffith', 'addressRegion' => 'ACT', 'postalCode' => '2603', 'addressCountry' => 'AU'),
	'geo' => array('@type' => 'GeoCoordinates', 'latitude' => -35.3280347, 'longitude' => 149.1425727),
	'areaServed' => array('@type' => 'City', 'name' => 'Canberra'),
	'hasMap' => 'https://www.google.com/maps/dir/?api=1&destination=10A+Barker+Street+Griffith+ACT+2603',
	'potentialAction' => array('@type' => 'ReserveAction', 'target' => $book),
);
$ptLd = array($ptBiz);

if ($isHome)
{
	$ptLd[] = array('@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => $site . '/#website', 'url' => $site . '/', 'name' => 'Pro Thais Massage', 'publisher' => array('@id' => $site . '/#business'));
}
elseif ($active)
{
	$crumbs = array(array('@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => $site . '/'));

	foreach ((array) $active->tree as $tid)
	{
		$ti = $menu->getItem((int) $tid);

		if ($ti && (int) $ti->id !== ($default ? (int) $default->id : 0))
		{
			$crumbs[] = array('@type' => 'ListItem', 'position' => count($crumbs) + 1, 'name' => html_entity_decode($ti->title, ENT_QUOTES, 'UTF-8'), 'item' => $site . '/' . ltrim($ti->route, '/'));
		}
	}

	if (count($crumbs) > 1)
	{
		$ptLd[] = array('@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $crumbs);
	}
}

foreach ($ptLd as $ld)
{
	$this->addCustomTag('<script type="application/ld+json">' . json_encode($ld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . '</script>');
}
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
<body class="site <?php echo $isHome ? 'is-home' : ($landing ? 'is-landing' : 'is-inner'); ?>">
<div class="pt-shell">
<?php require __DIR__ . '/partials/header.php'; ?>
<main id="main">
<?php if ($isHome) : ?>
	<jdoc:include type="message" />
<?php require __DIR__ . '/partials/home.php'; ?>
<?php if ($this->countModules('home-bottom')) : ?>
	<div class="wrap below"><jdoc:include type="modules" name="home-bottom" style="html5" /></div>
<?php endif; ?>
<?php elseif ($landing) : ?>
	<jdoc:include type="message" />
	<jdoc:include type="component" />
<?php require __DIR__ . '/partials/ready.php'; ?>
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
</div>
<jdoc:include type="modules" name="debug" style="none" />
</body>
</html>
