<?php
/** A photo grid for a Gallery page that has no content of its own. */
defined('_JEXEC') or defined('PT_PREVIEW') or die;

$photos = array('hero.jpg' => 'A treatment room', 'reception.jpg' => 'The reception desk', 'card-remedial.jpg' => 'A massage table', 'card-traditional-thai.jpg' => 'Thai herbal compress', 'card-aromatherapy.jpg' => 'Aromatherapy oils',
	'card-deep-tissue.jpg' => 'Hot stones', 'card-royal-thai.jpg' => 'Thai ornaments', 'card-foot-reflexology.jpg' => 'A foot bath with flowers', 'signature.jpg' => 'Coconut and hot stones');
?>
<section class="pt-gallery wrap" aria-label="Photos">
<?php foreach ($photos as $file => $alt) : ?>
	<img src="<?php echo $pt['base']; ?>/images/<?php echo $file; ?>" alt="<?php echo $alt; ?>" loading="lazy">
<?php endforeach; ?>
</section>
