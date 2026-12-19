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
	<div class="legal">
		<p class="copy">&copy; <?php echo date('Y'); ?> Pro Thais Massage. All rights reserved.</p>
		<p class="wc-credit"><span id="wc-quip" aria-hidden="true">Your competitors hope you don&rsquo;t click this.</span><a class="wc-link" id="wc-link" href="https://webculture.au/" target="_blank" rel="noopener noreferrer" aria-label="Web Culture"><span aria-hidden="true">&lt;/&gt; Web Culture</span></a><i class="wc-caret" aria-hidden="true"></i></p>
	</div>
</footer>
<script>
// phone menu: full screen, closes on the X, on Escape and when a link is chosen
(function(){var b=document.querySelector('.nav-toggle'),n=document.getElementById('pt-nav'),x=n&&n.querySelector('.nav-close');if(!b||!n)return;
function set(o){n.classList.toggle('open',o);b.setAttribute('aria-expanded',o?'true':'false');document.documentElement.classList.toggle('pt-menu-open',o);if(o&&x)x.focus();else if(!o&&document.activeElement&&n.contains(document.activeElement))b.focus();}
b.addEventListener('click',function(){set(!n.classList.contains('open'));});if(x)x.addEventListener('click',function(){set(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&n.classList.contains('open'))set(false);});
n.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('a'))set(false);});})();
// Web Culture footer credit: quips typed out and deleted one letter at a time
(function(){
  var quips = [
    "Your competitors hope you don\u2019t click this.",
    "Caught you reading the footer. We build the rest, too.",
    "We built everything above this line. Yours could be next.",
    "Nice site. We know a team.",
    "You made it to the bottom. Your new website could start here.",
    "If your website still says \u201ccoming soon\u201d, we should talk.",
    "Go on, click it. Your current website won\u2019t find out.",
    "We\u2019re the reason this looks good on your phone.",
    "Your next website is hiding in someone else\u2019s footer.",
    "We put a little too much effort into this footer. Imagine what we\u2019d do with your homepage."
  ];
  var text = document.getElementById("wc-quip"), link = document.getElementById("wc-link"); if (!text || !link) return;
  var linkText = link.firstElementChild, SIGN = "</> Web Culture"; // typed after each statement, as part of the same line
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var index = Math.floor(Math.random() * quips.length), length = 0, deleting = false, timer;
  function show(line, n) {
    text.textContent = line.slice(0, n);
    var k = Math.max(0, n - line.length - 1); // one space between the statement and the sign
    linkText.textContent = SIGN.slice(0, k);
    link.classList.toggle("empty", k === 0);
  }
  function tick() {
    var line = quips[index], total = line.length + 1 + SIGN.length;
    length += deleting ? -1 : 1;
    show(line, length);
    var delay = deleting ? 25 : 45;
    if (!deleting && length === total) { deleting = true; delay = 10000; }
    else if (deleting && length === 0) { deleting = false; index = (index + 1) % quips.length; delay = 250; }
    timer = window.setTimeout(tick, delay);
  }
  function start() {
    window.clearTimeout(timer);
    text.parentElement.classList.toggle("still", reducedMotion.matches);
    if (reducedMotion.matches) { show(quips[index], quips[index].length + 1 + SIGN.length); return; }
    length = 0; deleting = false; tick();
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", start);
  start();
})();
</script>
