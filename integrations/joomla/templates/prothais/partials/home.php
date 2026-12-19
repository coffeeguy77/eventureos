<?php
defined('_JEXEC') or defined('PT_PREVIEW') or die;

?>
<section class="hero">
	<img class="photo" src="<?php echo $pt['base']; ?>/images/hero.jpg" width="1180" height="510" alt="Two massage tables in a treatment room at Pro Thais Massage">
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
	<div class="photo pair"><img src="<?php echo $pt['base']; ?>/images/gift-1.jpg" width="490" height="265" alt="A treatment room at Pro Thais Massage" loading="lazy"><img src="<?php echo $pt['base']; ?>/images/gift-2.jpg" width="490" height="265" alt="The candle-lit hallway" loading="lazy"></div>
	<div class="copy">
		<h2>Give the gift of relaxation.</h2>
		<p>Treat someone special to the restorative benefits of Thai massage with a Pro Thais Massage gift voucher.</p>
		<a class="btn btn-plum" href="<?php echo $pt['links']['gift']; ?>">Buy a gift voucher <?php echo pt_icon('chev'); ?></a>
	</div>
	<?php echo pt_lotus('lotus-r'); ?>
</section>

<section class="visit">
	<div class="photo pair"><img src="<?php echo $pt['base']; ?>/images/visit-1.jpg" width="548" height="279" alt="The waiting area at Pro Thais Massage" loading="lazy"><img src="<?php echo $pt['base']; ?>/images/visit-2.jpg" width="548" height="279" alt="A gold Thai panel in the foot massage room" loading="lazy"></div>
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

<?php require __DIR__ . '/ready.php'; ?>
