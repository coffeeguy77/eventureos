<?php defined('_JEXEC') or defined('PT_PREVIEW') or die; ?>
<a class="pt-skip" href="#main">Skip to content</a>
<div class="topbar">
	<a class="l" href="https://www.google.com/maps/dir/?api=1&amp;destination=<?php echo rawurlencode(html_entity_decode(strip_tags($pt['address']), ENT_QUOTES, 'UTF-8')); ?>" target="_blank" rel="noopener" aria-label="<?php echo $pt['suburb']; ?>: open directions in Google Maps"><?php echo pt_icon('pin-f'); ?><span><?php echo $pt['suburb']; ?></span></a>
	<div class="r"><?php echo pt_icon('phone-f'); ?><a href="<?php echo $pt['tel']; ?>"><?php echo $pt['phone']; ?></a><span class="sep"></span><span>Open 7 days</span></div>
</div>
<header class="site-header">
	<a class="brand" href="<?php echo $pt['home']; ?>"><img class="lg-light" src="<?php echo $pt['base']; ?>/images/logo.png" width="520" height="112" alt="Pro Thais Massage"><img class="lg-dark" src="<?php echo $pt['base']; ?>/images/logo-footer.png" width="402" height="86" alt="" aria-hidden="true"></a>
	<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="pt-nav" aria-label="Menu"><?php echo pt_icon('menu'); ?></button>
	<nav class="nav" id="pt-nav" aria-label="Main">
		<div class="nav-top"><img src="<?php echo $pt['base']; ?>/images/logo-footer.png" width="402" height="86" alt="Pro Thais Massage"><button class="nav-close" type="button" aria-label="Close menu"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
		<ul>
<?php foreach ($pt['nav'] as $n) : ?>
			<li<?php echo !empty($n['children']) ? ' class="has-sub"' : ''; ?>><a class="item" href="<?php echo $n['url']; ?>"<?php echo !empty($n['active']) ? ' aria-current="page"' : ''; ?>><?php echo $n['title']; ?></a>
<?php if (!empty($n['children'])) : ?>
				<ul class="sub">
<?php foreach ($n['children'] as $c) : ?>
					<li><a href="<?php echo $c['url']; ?>"><?php echo $c['title']; ?></a></li>
<?php endforeach; ?>
				</ul>
<?php endif; ?>
			</li>
<?php endforeach; ?>
		</ul>
		<div class="nav-acts">
			<a class="btn btn-plum" href="<?php echo $pt['book']; ?>">Book Now</a>
			<a class="btn call" href="<?php echo $pt['tel']; ?>"><?php echo pt_icon('phone-f'); ?>Call now</a>
			<a class="btn dir" href="https://www.google.com/maps/dir/?api=1&amp;destination=<?php echo rawurlencode(html_entity_decode(strip_tags($pt['address']), ENT_QUOTES, 'UTF-8')); ?>" target="_blank" rel="noopener"><?php echo pt_icon('pin-f'); ?>Directions</a>
		</div>
	</nav>
</header>
