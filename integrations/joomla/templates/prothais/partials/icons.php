<?php
/** Pro Thais template: the line icons, drawn in the page so nothing extra is downloaded. */
defined('_JEXEC') or defined('PT_PREVIEW') or die;

function pt_icon($name, $class = '')
{
	static $paths = array(
		'pin'      => '<path d="M12 21s-6.5-6.1-6.5-11A6.5 6.5 0 0 1 18.5 10c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
		'pin-f'    => '<path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2z"/>',
		'phone-f'  => '<path d="M6.6 2.8l2.5-.600c.600-.100 1.2.200 1.4.800l1.1 2.9c.200.5 0 1.1-.400 1.4L9.7 8.5c.900 2.1 2.6 3.8 4.7 4.8l1.3-1.6c.300-.400.9-.600 1.4-.400l2.9 1.2c.600.2.900.8.800 1.4l-.600 2.5c-.100.6-.700 1-1.3 1C10.4 17.4 5.1 12.1 5.1 5.6c0-.600.4-1.2 1-1.3z" transform="translate(.5 1.5)"/>',
		'calendar' => '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2"/>',
		'leaf'     => '<path d="M5 19c0-8 5-13 15-14-.5 9-5 15-13 14.5"/><path d="M4 21c2-5 5.5-9 11-11.5"/>',
		'clock'    => '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
		'chev'     => '<path d="M9 5l7 7-7 7"/>',
		'menu'     => '<path d="M4 7h16M4 12h16M4 17h16"/>',
		'lotus'    => '<path d="M12 5c-2 2.3-3 4.6-3 7s1 4.3 3 5.5c2-1.2 3-3.1 3-5.5s-1-4.7-3-7z"/><path d="M9.2 9.3C7.3 8.6 5.6 8.6 4 9.2c.3 3.4 2.3 6.3 6.2 7.9M14.8 9.3c1.9-.700 3.6-.700 5.2-.100-.3 3.4-2.3 6.3-6.2 7.9"/><path d="M4.7 12.7c-1.3.200-2.4.700-3.2 1.4 1.6 2.7 4.6 4 8.5 3.6M19.3 12.7c1.3.200 2.4.700 3.2 1.4-1.6 2.7-4.6 4-8.5 3.6"/><path d="M5 20h14"/>',
	);

	if (!isset($paths[$name]))
	{
		return '';
	}

	$fill = substr($name, -2) === '-f' ? ' f' : '';

	return '<svg class="i' . $fill . ($class ? ' ' . $class : '') . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' . $paths[$name] . '</svg>';
}

/** The big outlined lotus used as a corner ornament. */
function pt_lotus($class)
{
	return '<svg class="' . $class . '" viewBox="0 0 240 200" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true" focusable="false">'
		. '<path d="M120 20c-22 26-33 52-33 80s11 50 33 64c22-14 33-36 33-64s-11-54-33-80z"/><path d="M120 44c-9 18-13 36-13 56s4 38 13 52M120 44c9 18 13 36 13 56s-4 38-13 52"/>'
		. '<path d="M90 70C68 60 48 58 30 64c2 40 26 76 74 96M150 70c22-10 42-12 60-6-2 40-26 76-74 96"/><path d="M44 78c10 30 30 56 60 78M196 78c-10 30-30 56-60 78"/>'
		. '<path d="M34 112c-14 2-26 8-34 16 18 32 52 46 100 40M206 112c14 2 26 8 34 16-18 32-52 46-100 40"/></svg>';
}
