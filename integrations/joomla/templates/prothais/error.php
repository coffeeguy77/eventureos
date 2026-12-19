<?php
defined('_JEXEC') or die;
$base = $this->baseurl . '/templates/' . $this->template;
$code = (int) $this->error->getCode();
$msg  = $code === 404 ? "That page isn't here any more." : 'Something went wrong loading this page.';
?>
<!DOCTYPE html>
<html lang="<?php echo $this->language; ?>">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?php echo $code; ?> - Pro Thais Massage</title><link rel="stylesheet" href="<?php echo $base; ?>/css/template.css"></head>
<body>
<header class="site-header"><a class="brand" href="<?php echo $this->baseurl; ?>/"><img src="<?php echo $base; ?>/images/logo.png" width="520" height="112" alt="Pro Thais Massage"></a></header>
<main id="main"><div class="page-head"><h1><?php echo $code === 404 ? 'Page not found' : 'Sorry'; ?></h1></div>
<div class="page wrap"><div class="content"><p><?php echo $msg; ?></p><p><a class="btn btn-plum" href="<?php echo $this->baseurl; ?>/">Back to the home page</a></p>
<?php if ($this->debug) : ?><pre style="white-space:pre-wrap;font-size:.9rem"><?php echo htmlspecialchars($this->error->getMessage(), ENT_QUOTES, 'UTF-8'); ?></pre><?php endif; ?></div></div></main>
</body>
</html>
