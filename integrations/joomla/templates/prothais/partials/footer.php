<?php defined('_JEXEC') or defined('PT_PREVIEW') or die; $L = $pt['links']; ?>
<footer class="site-footer">
	<a class="logo" href="<?php echo $pt['home']; ?>"><img src="<?php echo $pt['base']; ?>/images/logo-footer.png" width="402" height="86" alt="Pro Thais Massage"></a>
	<span class="rule"></span>
	<div class="cols">
		<div><h4>Treatments</h4><ul>
			<li><a href="<?php echo $L['treatments']; ?>">Traditional Thai</a></li><li><a href="<?php echo $L['treatments']; ?>">Remedial</a></li><li><a href="<?php echo $L['treatments']; ?>">Aromatherapy</a></li>
			<li><a href="<?php echo $L['treatments']; ?>">Deep Tissue</a></li><li><a href="<?php echo $L['treatments']; ?>">Royal Thai</a></li><li><a href="<?php echo $L['treatments']; ?>">Foot Reflexology</a></li></ul></div>
		<div><h4>Prices &amp; Packages</h4><ul><li><a href="<?php echo $L['prices']; ?>">Prices</a></li><li><a href="<?php echo $L['prices']; ?>">Packages</a></li><li><a href="<?php echo $L['prices']; ?>">The Pro Thais Signature</a></li></ul></div>
		<div><h4>About Us</h4><ul><li><a href="<?php echo $L['about']; ?>">Our Studio</a></li><li><a href="<?php echo $L['about']; ?>">Our Approach</a></li></ul></div>
		<div><h4>Gift Vouchers</h4><ul><li><a href="<?php echo $L['gift']; ?>">Buy a Gift Voucher</a></li></ul></div>
		<div class="contact"><h4>Contact</h4><ul>
			<li><?php echo pt_icon('pin-f'); ?><span><?php echo str_replace(', Griffith', ',<br>Griffith', $pt['address']); ?></span></li>
			<li><?php echo pt_icon('phone-f'); ?><a href="<?php echo $pt['tel']; ?>"><?php echo $pt['phone']; ?></a></li></ul></div>
	</div>
	<span class="rule"></span>
	<div class="hours"><h4>Opening Hours</h4><ul><li><?php echo pt_icon('clock'); ?><span>Every day 10am–9pm<br>7pm–9pm by appointment</span></li></ul></div>
</footer>
<script>
(function(){var b=document.querySelector('.nav-toggle'),n=document.getElementById('pt-nav');if(!b||!n)return;b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false');});})();
</script>
