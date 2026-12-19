<?php defined('_JEXEC') or defined('PT_PREVIEW') or die;
// the shop's own photos, moving slowly past; the set is repeated so the loop has no visible join
$ptShots = array(
	array('photo-recep.jpg', 'The waiting area at Pro Thais Massage'),
	array('photo-single.jpg', 'A treatment room with a massage table and a Thai silk runner'),
	array('photo-hall.jpg', 'The candle-lit hallway'),
	array('photo-twin.jpg', 'A treatment room with two massage tables'),
	array('photo-foot.jpg', 'Foot massage chairs under a gold Thai panel'),
);
?>
<div class="pt-scroll photo">
	<div class="track">
<?php for ($ptI = 0; $ptI < 4; $ptI++) : foreach ($ptShots as $ptS) : ?>
		<img src="<?php echo $pt['base']; ?>/images/<?php echo $ptS[0]; ?>" alt="<?php echo $ptI ? '' : $ptS[1]; ?>"<?php echo $ptI ? ' aria-hidden="true"' : ''; ?> loading="lazy">
<?php endforeach; endfor; ?>
	</div>
</div>
