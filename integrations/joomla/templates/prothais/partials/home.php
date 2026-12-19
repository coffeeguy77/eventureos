<?php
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
<section class="hero">
	<img class="photo" src="<?php echo $pt['base']; ?>/images/hero.jpg" width="1180" height="510" alt="A treatment room at Pro Thais Massage with a massage table, orchids and a carved Thai panel">
	<?php echo pt_lotus('lotus'); ?>
	<div class="copy">
		<h1>Thai massage<br>in Canberra.</h1>
		<p class="tag">Time to feel like yourself again.</p>
		<div class="cta">
			<a class="btn btn-plum" href="<?php echo $pt['book']; ?>">Book your massage <?php echo pt_icon('chev'); ?></a>
			<a class="btn btn-line" href="<?php echo $pt['links']['treatments']; ?>">Explore treatments <?php echo pt_icon('chev'); ?></a>
		</div>
	</div>
</section>

<div class="points">
	<div class="p"><?php echo pt_icon('calendar'); ?>Open 7 days</div><span class="bar"></span>
	<div class="p"><?php echo pt_icon('leaf'); ?>Remedial health fund rebates*</div><span class="bar"></span>
	<div class="p"><?php echo pt_icon('pin'); ?>Griffith shops</div>
</div>

<section class="treatments wrap" aria-label="Treatments">
<?php foreach ($cards as $c) : ?>
	<a class="tcard" href="<?php echo $pt['links']['treatments']; ?>">
		<img src="<?php echo $pt['base']; ?>/images/card-<?php echo $c[2]; ?>.jpg" width="555" height="212" alt="" loading="lazy">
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

<section class="gift">
	<img class="photo" src="<?php echo $pt['base']; ?>/images/gift.jpg" width="980" height="265" alt="A Pro Thais Massage gift voucher tied with a gold ribbon" loading="lazy">
	<div class="copy">
		<h2>Give the gift of relaxation.</h2>
		<p>Treat someone special to the restorative benefits of Thai massage with a Pro Thais Massage gift voucher.</p>
		<a class="btn btn-plum" href="<?php echo $pt['links']['gift']; ?>">Buy a gift voucher <?php echo pt_icon('chev'); ?></a>
	</div>
	<?php echo pt_lotus('lotus-r'); ?>
</section>

<section class="visit">
	<img class="photo" src="<?php echo $pt['base']; ?>/images/reception.jpg" width="1097" height="279" alt="The reception desk at Pro Thais Massage" loading="lazy">
	<div class="copy">
		<h2>Visit us in Griffith</h2>
		<ul>
			<li><?php echo pt_icon('pin'); ?><?php echo $pt['address']; ?></li>
			<li><?php echo pt_icon('phone-f'); ?><a href="<?php echo $pt['tel']; ?>"><?php echo $pt['phone']; ?></a></li>
			<li><?php echo pt_icon('clock'); ?>Every day 10am–9pm</li>
			<li><?php echo pt_icon('calendar'); ?>7pm–9pm by appointment</li>
		</ul>
		<?php echo pt_lotus('lotus-r'); ?>
	</div>
</section>

<section class="ready">
	<?php echo pt_lotus('lotus-l'); ?>
	<h2>Ready to relax?</h2><span class="rule"></span>
	<p>Book your Thai massage at Pro Thais Massage, Griffith Canberra,<br class="wide">and take time for your wellbeing today.</p>
	<a class="btn btn-gold" href="<?php echo $pt['book']; ?>">Book Now <?php echo pt_icon('chev'); ?></a>
	<?php echo pt_lotus('lotus-r'); ?>
</section>
