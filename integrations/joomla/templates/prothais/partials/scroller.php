<?php defined('_JEXEC') or defined('PT_PREVIEW') or die;
// the shop's own photos, moving slowly past; the set is repeated so the loop has no visible join
$ptShots = array(
	array('photo-recep.jpg', 'The waiting area at Pro Thais Massage', 640, 974),
	array('photo-single.jpg', 'A treatment room with a massage table and a Thai silk runner', 640, 714),
	array('photo-hall.jpg', 'The candle-lit hallway', 640, 748),
	array('photo-twin.jpg', 'A treatment room with two massage tables', 900, 1200),
	array('photo-foot.jpg', 'Foot massage chairs under a gold Thai panel', 520, 791),
);
?>
<div class="pt-scroll photo">
	<div class="track">
<?php for ($ptI = 0; $ptI < 4; $ptI++) : foreach ($ptShots as $ptS) : ?>
		<img src="<?php echo $pt['base']; ?>/images/<?php echo $ptS[0]; ?>" alt="<?php echo $ptI ? '' : $ptS[1]; ?>"<?php echo $ptI ? ' aria-hidden="true"' : ''; ?> width="<?php echo $ptS[2]; ?>" height="<?php echo $ptS[3]; ?>">
<?php endforeach; endfor; ?>
	</div>
</div>
