<?php
/**
 * Site notices (1.6.0) — a scheduled announcement bar that turns itself on and off.
 *
 * Each notice has a start and end date; the connector shows the bar only while today is inside that
 * window (in the site's own timezone), so a "closed for Christmas" message appears on its own and
 * disappears the morning after it ends — no cron, no one to switch it off. Notices are stored in the
 * wcc_notices option and managed from the Web Culture command centre (EventureOS → Nerd Herd → Notices).
 * The bar is self-contained (its own prefixed styles), optional dismiss (remembered per visitor, and
 * shown again if the wording changes), an optional link, and a small set of on-brand colours.
 *
 * A library of ready-made Australian navy and military messages (Anzac Day, Remembrance Day, Australia
 * Day and so on) ships with the plugin and is offered through GET /notices so the command centre can
 * drop one in with its dates filled for the next occurrence.
 *
 * @package WebCultureConnector
 */

defined( 'ABSPATH' ) || exit;

class WCC_Notices {

	const OPTION = 'wcc_notices';

	/** Colour schemes the bar can use — key => [background, text, link]. On-brand, readable, dark-friendly. */
	public static function styles() {
		return array(
			'navy'  => array( 'bg' => '#0b2545', 'fg' => '#ffffff', 'link' => '#ffd166' ),
			'gold'  => array( 'bg' => '#c8a24a', 'fg' => '#1a1a1a', 'link' => '#0b2545' ),
			'red'   => array( 'bg' => '#8a1c1c', 'fg' => '#ffffff', 'link' => '#ffd166' ),
			'green' => array( 'bg' => '#1f5134', 'fg' => '#ffffff', 'link' => '#ffe08a' ),
			'light' => array( 'bg' => '#f4f1ea', 'fg' => '#1a1a1a', 'link' => '#0b2545' ),
		);
	}

	public static function init() {
		if ( is_admin() ) {
			return;
		}
		// Render in the footer, then move the bar to the very top of the page with a tiny script,
		// so it shows above the header on any theme whether or not it calls wp_body_open.
		add_action( 'wp_footer', array( __CLASS__, 'render' ), 20 );
	}

	/** All stored notices (raw). */
	public static function all() {
		$list = get_option( self::OPTION, array() );
		return is_array( $list ) ? array_values( $list ) : array();
	}

	/** Today's date in the site's own timezone, as YYYY-MM-DD. */
	private static function today() {
		return wp_date( 'Y-m-d' );
	}

	/** Is a notice live right now? Enabled, and today within [start, end] (either bound may be blank). */
	public static function is_active( $n ) {
		if ( empty( $n['enabled'] ) ) {
			return false;
		}
		$today = self::today();
		$start = isset( $n['start'] ) ? (string) $n['start'] : '';
		$end   = isset( $n['end'] ) ? (string) $n['end'] : '';
		if ( '' !== $start && $today < $start ) {
			return false;
		}
		if ( '' !== $end && $today > $end ) {
			return false;
		}
		return true;
	}

	/** The one notice to show now: the first enabled notice whose window includes today. */
	public static function active() {
		foreach ( self::all() as $n ) {
			if ( self::is_active( $n ) ) {
				return $n;
			}
		}
		return null;
	}

	/** A short signature of the wording, so a visitor who dismissed an old version sees the new one. */
	private static function sig( $n ) {
		return substr( md5( ( $n['title'] ?? '' ) . '|' . ( $n['body'] ?? '' ) . '|' . ( $n['end'] ?? '' ) ), 0, 8 );
	}

	/** Output the active notice bar (called on wp_footer). Nothing is printed when no notice is live. */
	public static function render() {
		$n = self::active();
		if ( ! $n ) {
			return;
		}
		$styles = self::styles();
		$key    = isset( $n['style'] ) && isset( $styles[ $n['style'] ] ) ? $n['style'] : 'navy';
		$c      = $styles[ $key ];
		$id     = isset( $n['id'] ) ? (string) $n['id'] : 'n';
		$dkey   = 'wccNotice_' . preg_replace( '/[^a-z0-9]/i', '', $id ) . '_' . self::sig( $n );
		$dismiss = ! empty( $n['dismissible'] );

		$title = trim( (string) ( $n['title'] ?? '' ) );
		$body  = trim( (string) ( $n['body'] ?? '' ) );
		$ltext = trim( (string) ( $n['link_text'] ?? '' ) );
		$lurl  = trim( (string) ( $n['link_url'] ?? '' ) );

		ob_start();
		?>
<div id="wcc-notice" data-wcc-key="<?php echo esc_attr( $dkey ); ?>"<?php echo $dismiss ? ' data-wcc-dismiss="1"' : ''; ?> role="region" aria-label="Site notice" style="display:none;background:<?php echo esc_attr( $c['bg'] ); ?>;color:<?php echo esc_attr( $c['fg'] ); ?>;">
	<div class="wcc-notice-in">
		<div class="wcc-notice-text">
			<?php if ( '' !== $title ) : ?><strong class="wcc-notice-title"><?php echo esc_html( $title ); ?></strong> <?php endif; ?>
			<span class="wcc-notice-body"><?php echo esc_html( $body ); ?></span>
			<?php if ( '' !== $ltext && '' !== $lurl ) : ?>
				<a class="wcc-notice-link" href="<?php echo esc_url( $lurl ); ?>" style="color:<?php echo esc_attr( $c['link'] ); ?>;"><?php echo esc_html( $ltext ); ?></a>
			<?php endif; ?>
		</div>
		<?php if ( $dismiss ) : ?>
			<button type="button" class="wcc-notice-x" aria-label="Dismiss" style="color:<?php echo esc_attr( $c['fg'] ); ?>;">&times;</button>
		<?php endif; ?>
	</div>
</div>
<style>
#wcc-notice{width:100%;font-size:15px;line-height:1.45;box-sizing:border-box;}
#wcc-notice .wcc-notice-in{max-width:1200px;margin:0 auto;padding:10px 18px;display:flex;align-items:center;gap:14px;}
#wcc-notice .wcc-notice-text{flex:1 1 auto;}
#wcc-notice .wcc-notice-title{font-weight:700;}
#wcc-notice .wcc-notice-link{font-weight:600;text-decoration:underline;white-space:nowrap;}
#wcc-notice .wcc-notice-x{flex:0 0 auto;background:none;border:0;font-size:22px;line-height:1;cursor:pointer;padding:0 4px;opacity:.85;}
#wcc-notice .wcc-notice-x:hover{opacity:1;}
@media (max-width:600px){#wcc-notice{font-size:14px;}#wcc-notice .wcc-notice-in{padding:9px 14px;gap:10px;}}
</style>
<script>
(function(){
	var el=document.getElementById('wcc-notice');
	if(!el)return;
	var k=el.getAttribute('data-wcc-key');
	try{ if(el.getAttribute('data-wcc-dismiss')==='1' && k && localStorage.getItem(k)==='1'){ el.parentNode.removeChild(el); return; } }catch(e){}
	// move to the very top of the page so it sits above the header on any theme
	if(document.body){ document.body.insertBefore(el, document.body.firstChild); }
	el.style.display='block';
	var x=el.querySelector('.wcc-notice-x');
	if(x){ x.addEventListener('click',function(){ try{ if(k)localStorage.setItem(k,'1'); }catch(e){} el.parentNode.removeChild(el); }); }
})();
</script>
		<?php
		echo ob_get_clean(); // phpcs:ignore WordPress.Security.EscapingOutput.OutputNotEscaped -- built above with esc_* on every dynamic value.
	}

	// --------------------------------------------------------------------------------------------
	// Saving
	// --------------------------------------------------------------------------------------------

	/** Clean one notice from the command centre into the shape we store. */
	private static function clean( $n ) {
		$n      = (array) $n;
		$styles = self::styles();
		$style  = isset( $n['style'] ) && isset( $styles[ (string) $n['style'] ] ) ? (string) $n['style'] : 'navy';
		$date   = function ( $v ) {
			$v = trim( (string) $v );
			return preg_match( '/^\d{4}-\d{2}-\d{2}$/', $v ) ? $v : '';
		};
		$id = isset( $n['id'] ) ? preg_replace( '/[^a-z0-9_-]/i', '', (string) $n['id'] ) : '';
		if ( '' === $id ) {
			$id = 'n' . substr( md5( uniqid( '', true ) ), 0, 10 );
		}
		$lurl = esc_url_raw( trim( (string) ( $n['link_url'] ?? '' ) ) );
		return array(
			'id'          => $id,
			'enabled'     => ! empty( $n['enabled'] ),
			'title'       => sanitize_text_field( (string) ( $n['title'] ?? '' ) ),
			'body'        => sanitize_text_field( (string) ( $n['body'] ?? '' ) ),
			'start'       => $date( $n['start'] ?? '' ),
			'end'         => $date( $n['end'] ?? '' ),
			'style'       => $style,
			'link_text'   => sanitize_text_field( (string) ( $n['link_text'] ?? '' ) ),
			'link_url'    => $lurl,
			'dismissible' => ! empty( $n['dismissible'] ),
		);
	}

	/** Replace the whole list of notices (the command centre always sends the full set). */
	public static function save( $list ) {
		$clean = array();
		foreach ( (array) $list as $n ) {
			$c = self::clean( $n );
			// Skip blank rows (no title and no body).
			if ( '' === $c['title'] && '' === $c['body'] ) {
				continue;
			}
			$clean[] = $c;
		}
		update_option( self::OPTION, $clean, false );
		// Purge the page cache so the notice appears (or clears) straight away for every visitor,
		// not only after the host's cache happens to expire.
		if ( class_exists( 'WCC_Maintenance' ) && method_exists( 'WCC_Maintenance', 'purge_caches' ) ) {
			WCC_Maintenance::purge_caches();
		}
		return $clean;
	}

	// --------------------------------------------------------------------------------------------
	// REST
	// --------------------------------------------------------------------------------------------

	public static function rest_get() {
		return array(
			'notices'  => self::all(),
			'presets'  => self::presets(),
			'styles'   => array_keys( self::styles() ),
			'today'    => self::today(),
			'timezone' => wp_timezone_string(),
		);
	}

	public static function rest_save( $p ) {
		$p    = (array) $p;
		$list = isset( $p['notices'] ) && is_array( $p['notices'] ) ? $p['notices'] : array();
		$saved = self::save( $list );
		if ( class_exists( 'WCC_Maintenance' ) ) {
			WCC_Maintenance::log( 'notices', sprintf( '%d site notice%s saved', count( $saved ), 1 === count( $saved ) ? '' : 's' ) );
		}
		return array(
			'notices' => $saved,
			'today'   => self::today(),
		);
	}

	// --------------------------------------------------------------------------------------------
	// Preset library — ready-made Australian navy / military messages
	// --------------------------------------------------------------------------------------------

	/**
	 * Each preset carries a month and day for its occasion and how many days before and after to show
	 * the bar; the command centre turns that into real start and end dates for the next occurrence.
	 * Wording is a respectful default the user can edit. Solemn days of remembrance carry no sales line.
	 */
	public static function presets() {
		return array(
			array(
				'key'     => 'christmas',
				'label'   => 'Christmas & New Year hours',
				'title'   => 'Christmas & New Year hours',
				'body'    => 'We are closed for the holiday period. You can still place orders online anytime — they will be processed when we return. Wishing you a safe and happy festive season.',
				'style'   => 'navy',
				'month'   => 12,
				'day'     => 24,
				'lead'    => 10,
				'trail'   => 13,
				'solemn'  => false,
			),
			array(
				'key'     => 'australia-day',
				'label'   => 'Australia Day (26 Jan)',
				'title'   => 'Australia Day',
				'body'    => 'Wishing our Navy community a happy Australia Day. Orders placed on the public holiday will be dispatched the next business day.',
				'style'   => 'navy',
				'month'   => 1,
				'day'     => 26,
				'lead'    => 2,
				'trail'   => 0,
				'solemn'  => false,
			),
			array(
				'key'     => 'anzac-day',
				'label'   => 'Anzac Day (25 Apr) — Lest We Forget',
				'title'   => 'Anzac Day — Lest We Forget',
				'body'    => 'Today we pause to honour all who have served and sacrificed. Lest we forget. Our team is observing Anzac Day; orders will be dispatched the next business day.',
				'style'   => 'navy',
				'month'   => 4,
				'day'     => 25,
				'lead'    => 1,
				'trail'   => 0,
				'solemn'  => true,
			),
			array(
				'key'     => 'coral-sea',
				'label'   => 'Battle of the Coral Sea (May)',
				'title'   => 'Battle of the Coral Sea',
				'body'    => 'We remember the sailors of the Battle of the Coral Sea and the enduring friendship it forged. We honour their service.',
				'style'   => 'navy',
				'month'   => 5,
				'day'     => 8,
				'lead'    => 1,
				'trail'   => 1,
				'solemn'  => true,
			),
			array(
				'key'     => 'ran-birthday',
				'label'   => 'Royal Australian Navy Birthday (10 Jul)',
				'title'   => 'Happy Birthday to the Royal Australian Navy',
				'body'    => 'Celebrating the Royal Australian Navy and the men and women who serve our nation at sea, past and present.',
				'style'   => 'gold',
				'month'   => 7,
				'day'     => 10,
				'lead'    => 1,
				'trail'   => 1,
				'solemn'  => false,
			),
			array(
				'key'     => 'vietnam-veterans',
				'label'   => "Vietnam Veterans' Day / Long Tan (18 Aug)",
				'title'   => "Vietnam Veterans' Day",
				'body'    => 'On Vietnam Veterans\' Day we remember all who served in Vietnam, and the Battle of Long Tan. We honour their service and sacrifice.',
				'style'   => 'navy',
				'month'   => 8,
				'day'     => 18,
				'lead'    => 0,
				'trail'   => 0,
				'solemn'  => true,
			),
			array(
				'key'     => 'remembrance-day',
				'label'   => 'Remembrance Day (11 Nov) — Lest We Forget',
				'title'   => 'Remembrance Day — Lest We Forget',
				'body'    => 'At the eleventh hour we pause to remember all who served and those who did not return. Lest we forget.',
				'style'   => 'navy',
				'month'   => 11,
				'day'     => 11,
				'lead'    => 0,
				'trail'   => 0,
				'solemn'  => true,
			),
		);
	}
}
