<?php
if (!defined('ABSPATH')) exit;

// Only the workshop page is read-only; other posts keep their discussion settings.
add_filter('comments_open', function($open, $post_id) {
    $page = (int) get_option('nardoon_front_page');
    return $page && (int) $post_id === $page ? false : $open;
}, 10, 2);

function nd_guestbook_entry($quote) {
    $name = $quote['author'];
    preg_match('/^./us', $name, $initial);
    echo '<article class="nd-note nd-quote-card"><span class="nd-quote-stamp" aria-hidden="true">❝</span><blockquote dir="auto">'.esc_html($quote['body']).'</blockquote><div class="nd-note-by"><span aria-hidden="true" class="nd-note-initial">'.esc_html($initial[0]??'').'</span><div><strong dir="auto">'.esc_html($name).'</strong><small>'.esc_html($quote['caption']).'</small></div></div></article>';
}

add_shortcode('nardoon_comments', function() {
    $id = (int) get_option('nardoon_front_page');
    if (!$id || get_post_status($id) !== 'publish') return '';
    $page = min(100000, max(1, absint($_GET['nd_notes'] ?? 1)));
    $per_page = 2;
    $notes = array_slice(nd_quotes(false),($page-1)*$per_page,$per_page+1);
    $more = count($notes) > $per_page;
    $base = get_permalink($id);
    ob_start();
    echo '<section class="nd-comments page-width" dir="rtl" id="comments" aria-labelledby="nd-comments-title"><div class="nd-guestbook nd-voices"><div class="nd-book-heading"><span class="eyebrow">♡ روایتِ همراهان ناردون</span><h2 id="nd-comments-title">آنچه شما در مورد ما می‌گویید</h2><span class="nd-voice-stitch" aria-hidden="true"></span></div>';
    if ($notes) { echo '<div class="nd-note-list">'; foreach(array_slice($notes, 0, $per_page) as $note) nd_guestbook_entry($note); echo '</div>'; }
    else echo '<p class="nd-comment-empty">هنوز روایتی برای انتشار انتخاب نشده است.</p>';
    if ($page > 1 || $more) {
        echo '<nav class="nd-comment-pager" aria-label="صفحات نظرات">';
        if ($page > 1) echo '<a href="'.esc_url(add_query_arg('nd_notes', $page-1, $base).'#comments').'">تازه‌تر</a>';
        echo '<span>صفحهٔ '.esc_html(number_format_i18n($page)).'</span>';
        if ($more) echo '<a href="'.esc_url(add_query_arg('nd_notes', $page+1, $base).'#comments').'">قدیمی‌تر</a>';
        echo '</nav>';
    }
    echo '</div></section>';
    return ob_get_clean();
});

// Upgrading an existing workshop adds only this widget, keeping all previous edits.
add_action('admin_init', function() {
    $id = (int) get_option('nardoon_front_page');
    if (!$id || !current_user_can('edit_post', $id) || get_post_meta($id, '_nd_guestbook_installed', true)) return;
    $raw = get_post_meta($id, '_elementor_data', true);
    $layout = json_decode($raw, true);
    if (!isset($layout[0]['elements']) || !is_array($layout[0]['elements'])) return;
    if (strpos($raw, '[nardoon_comments]') === false) {
        $nodes =& $layout[0]['elements']; $at = count($nodes);
        foreach ($nodes as $i=>$node) if (strpos($node['settings']['css_classes'] ?? '', 'contact-strip') !== false) { $at = $i; break; }
        $widget = ['id'=>substr(wp_generate_uuid4(),0,7), 'elType'=>'widget', 'widgetType'=>'shortcode', 'settings'=>['shortcode'=>'[nardoon_comments]'], 'elements'=>[]];
        array_splice($nodes, $at, 0, [$widget]);
        update_post_meta($id, '_elementor_data', wp_slash(wp_json_encode($layout, JSON_UNESCAPED_UNICODE)));
        delete_post_meta($id, '_elementor_css');
        wp_update_post(['ID'=>$id, 'comment_status'=>'closed']);
    }
    update_post_meta($id, '_nd_guestbook_installed', '1');
});
