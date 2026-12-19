<?php
/** The treatment cards, the signature treatment and the packages. Used on the home page, and on a Services page that has no content of its own. */
defined('_JEXEC') or defined('PT_PREVIEW') or die;

$cards = array(
	array('Traditional Thai', '$95 / 60 min', 'traditional-thai'),
	array('Remedial', '$110 / 60 min', 'remedial'),
	array('Aromatherapy', '$100 / 60 min', 'aromatherapy'),
	array('Deep Tissue', '$110 / 60 min', 'deep-tissue'),
	array('Royal Thai', '$99 / 60 min', 'royal-thai'),
	array('Foot Reflexology', '$95 / 60 min', 'foot-reflexology'),
);
$packages = array(
	array('Sabai', '$120', 'A relaxing and restorative treatment for total body balance.'),
	array('Sabai Dee', '$168', 'A deeper, more targeted treatment to relieve tension and refresh.'),
	array('Sabai AA-Rom', '$195', 'Our indulgent wellness package for deeper relaxation and lasting renewal.'),
);
?>
<section class="treatments wrap" aria-label="Treatments">
<?php foreach ($cards as $c) : ?>
	<a class="tcard" href="<?php echo isset($pt['treat'][$c[2]]) ? $pt['treat'][$c[2]] : $pt['links']['treatments']; ?>">
		<img src="<?php echo $pt['base']; ?>/images/card-<?php echo $c[2]; ?>.jpg" width="570" height="222" alt="" loading="lazy">
		<div class="b"><div><h3><?php echo $c[0]; ?></h3><div class="price"><?php echo $c[1]; ?></div></div><?php echo pt_icon('chev'); ?></div>
	</a>
<?php endforeach; ?>
</section>

<section class="signature">
	<img class="photo" src="<?php echo $pt['base']; ?>/images/signature.jpg" width="960" height="287" alt="" loading="lazy">
	<div class="copy">
		<h2>The Pro Thais Signature</h2>
		<p>Our premium treatment combining traditional Thai techniques with targeted therapeutic work and warm coconut oil for deep relaxation and total renewal.</p>
		<div class="price">$120 / 60 min</div>
	</div>
	<?php echo pt_lotus('lotus-r'); ?>
</section>

<section class="packages wrap" aria-label="Packages">
<?php foreach ($packages as $p) : ?>
	<div class="pkg">
		<?php echo pt_icon('lotus', 'ico'); ?><span class="rule"></span>
		<div><div class="top"><h3><?php echo $p[0]; ?></h3><span class="price"><?php echo $p[1]; ?></span></div><p><?php echo $p[2]; ?></p></div>
	</div>
<?php endforeach; ?>
</section>
