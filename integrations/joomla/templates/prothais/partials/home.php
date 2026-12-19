<?php
defined('_JEXEC') or defined('PT_PREVIEW') or die;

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

<?php require __DIR__ . '/treatments.php'; ?>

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
