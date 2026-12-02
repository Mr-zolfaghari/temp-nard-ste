<?php
/**
 * Plugin Name: ناردون | کارگاه عروسک‌های دست‌ساز
 * Description: ساخت برگهٔ اصلی با ابزارک‌های بومی المنتور، آلبوم عروسک‌ها و صندوق درخواست‌های خصوصی کارگاه.
 * Version: 2.4.0
 * Requires PHP: 7.4
 * Author: کارگاه ناردون
 * Text Domain: nardoon-workshop
 */
if (!defined('ABSPATH')) exit;
define('ND_WORKSHOP_DIR', plugin_dir_path(__FILE__));
define('ND_WORKSHOP_URL', plugin_dir_url(__FILE__));
require_once ND_WORKSHOP_DIR.'comments.php';
require_once ND_WORKSHOP_DIR.'commerce.php';
require_once ND_WORKSHOP_DIR.'private-desk.php';
require_once ND_WORKSHOP_DIR.'editorial.php';
require_once ND_WORKSHOP_DIR.'contributions.php';
require_once ND_WORKSHOP_DIR.'keepsakes.php';
require_once ND_WORKSHOP_DIR.'seo.php';
function nd_types() {
    register_post_type('nardoon_doll', ['labels'=>['name'=>'عروسک‌های ناردون','singular_name'=>'عروسک','add_new_item'=>'افزودن عروسک','edit_item'=>'ویرایش عروسک'],'public'=>false,'show_ui'=>true,'show_in_rest'=>true,'menu_icon'=>'dashicons-heart','supports'=>['title','editor','thumbnail']]);
    register_taxonomy('nardoon_family','nardoon_doll',['hierarchical'=>true,'show_ui'=>true,'show_in_rest'=>true,'label'=>'خانوادهٔ عروسک']);
    register_post_type('nardoon_request',['labels'=>['name'=>'دفتر درخواست‌ها','singular_name'=>'درخواست'],'public'=>false,'show_ui'=>true,'show_in_rest'=>false,'exclude_from_search'=>true,'menu_icon'=>'dashicons-email-alt','capabilities'=>['create_posts'=>'do_not_allow'],'map_meta_cap'=>true,'supports'=>['title','editor']]);
}
add_action('init','nd_types');
add_action('admin_menu',function(){add_management_page('راه‌اندازی ناردون','راه‌اندازی ناردون','manage_options','nardoon-setup','nd_setup_screen');});
function nd_setup_screen(){
    if(!current_user_can('manage_options')) return;
    $id=(int)get_option('nardoon_front_page');
    echo '<div class="wrap" dir="rtl"><h1>راه‌اندازی کارگاه ناردون</h1>';
    nd_install_suggestions();update_option('nd_deps_noted','2.0.0',false);
    if($id && get_post($id)){echo '<div class="notice notice-success"><p>برگهٔ ناردون آماده است. محتوای ویرایش‌شدهٔ شما بازنویسی نمی‌شود.</p></div><p><a class="button button-primary" href="'.esc_url(admin_url('post.php?post='.$id.'&action=elementor')).'">ویرایش خانه با المنتور</a> <a class="button" href="'.esc_url(get_permalink($id)).'">دیدن برگه</a></p><p>برای تکمیل آلبوم به «عروسک‌های ناردون» بروید. عنوان، توضیحات، تصویر شاخص و خانواده را انتخاب کنید. پیام‌های واقعی در «دفتر درخواست‌ها» ذخیره می‌شوند.</p></div>';return;}
    if(!did_action('elementor/loaded') || get_template()!=='hello-elementor'){echo '<div class="notice notice-warning"><p>ابتدا قالب Hello Elementor و افزونهٔ Elementor را نصب و فعال کنید. المنتور پرو لازم نیست.</p></div></div>';return;}
    echo '<p>عکس واقعی عروسک در رسانه‌ها وارد می‌شود و یک برگهٔ جدید با عنوان «خانه‌ی ناردون» ساخته خواهد شد. هیچ برگه یا محصول قبلی حذف نمی‌شود.</p><form method="post" action="'.esc_url(admin_url('admin-post.php')).'"><input name="action" type="hidden" value="nardoon_install">';wp_nonce_field('nardoon_install');nd_wc_setup_fields();echo '<p><label><input type="checkbox" name="front" value="1" checked> همین برگه را به‌عنوان صفحهٔ اصلی سایت تنظیم کن.</label></p>';submit_button('ساخت برگه و آلبوم ناردون');echo '</form></div>';
}
function nd_import_asset($file,$name){
    $known=(int)get_option('nd_asset_'.md5($file));if($known && get_post($known))return $known;
    require_once ABSPATH.'wp-admin/includes/file.php';require_once ABSPATH.'wp-admin/includes/media.php';require_once ABSPATH.'wp-admin/includes/image.php';
    $tmp=wp_tempnam($file);if(!$tmp || !copy(ND_WORKSHOP_DIR.'assets/images/'.$file,$tmp))return new WP_Error('media','کپی تصویر ممکن نشد.');
    $id=media_handle_sideload(['name'=>sanitize_file_name($file),'tmp_name'=>$tmp],0,$name);
    if(is_wp_error($id)){@unlink($tmp);return $id;}
    update_post_meta($id,'_wp_attachment_image_alt',$name);update_option('nd_asset_'.md5($file),$id,false);return $id;
}
add_action('admin_post_nardoon_install',function(){
    if(!current_user_can('manage_options'))wp_die('دسترسی ندارید.');check_admin_referer('nardoon_install');
    if(!did_action('elementor/loaded') || get_template()!=='hello-elementor')wp_die('قالب سلام المنتور و افزونهٔ المنتور باید فعال باشند.');
    if(get_post((int)get_option('nardoon_front_page')) && (int)get_option('nardoon_front_page')){wp_safe_redirect(admin_url('tools.php?page=nardoon-setup'));exit;}
    nd_wc_set_default();
    $photos=[];foreach(['nardoon-grandma.webp'=>'مادربزرگِ یلدایی','grandmother.webp'=>'تصویرسازی مادربزرگ','grandfather.webp'=>'تصویرسازی پدربزرگ','couple-keepsake.webp'=>'دو قاب یادگاری از زوج‌های ناردون','pomegranate-stitches.webp'=>'تصویرسازی آبرنگیِ حلقهٔ گلدوزی با نقش انار، نخ و قیچی خیاطی','sewing.webp'=>'چرخ خیاطی ناردون','yarn.webp'=>'کاموا و میل بافتنی','wildflowers.webp'=>'گل‌های کارگاه'] as $file=>$label){$p=nd_import_asset($file,$label);if(is_wp_error($p))wp_die(esc_html($p->get_error_message()));$photos[$file]=['url'=>wp_get_attachment_url($p),'id'=>$p];}
    foreach(['grandmothers'=>'مادربزرگ‌ها','grandfathers'=>'پدربزرگ‌ها','couples'=>'زوج‌های ناردون'] as $slug=>$title){if(!term_exists($slug,'nardoon_family'))wp_insert_term($title,'nardoon_family',['slug'=>$slug]);}
    $existing=get_posts(['post_type'=>'nardoon_doll','meta_key'=>'_nd_original','meta_value'=>'yalda','posts_per_page'=>1]);
    if(!$existing){$doll=wp_insert_post(['post_type'=>'nardoon_doll','post_status'=>'publish','post_name'=>'yalda-grandmother','post_title'=>'مادربزرگِ یلدایی','post_content'=>'با روسری گل‌دار قرمز، عینک گرد و یک قاچ هندوانه در دست، مادربزرگِ یلدایی یاد شب‌های دورهمی را زنده می‌کند. لباس، صورت و جزئیات این عروسک در کارگاه ناردون با دست ساخته شده‌اند.'],true);if(is_wp_error($doll))wp_die(esc_html($doll->get_error_message()));set_post_thumbnail($doll,$photos['nardoon-grandma.webp']['id']);$term=get_term_by('slug','grandmothers','nardoon_family');if($term)wp_set_object_terms($doll,[(int)$term->term_id],'nardoon_family');update_post_meta($doll,'_nd_original','yalda');}
    $template=json_decode(file_get_contents(ND_WORKSHOP_DIR.'home.elementor.json'),true);if(empty($template['content']))wp_die('فایل برگه خوانده نشد.');
    $replace=function(&$v)use(&$replace,$photos){if(is_array($v)){if(isset($v['url']) && strpos((string)$v['url'],'nd-media:')===0){$file=substr($v['url'],9);$v=$photos[$file]??$v;}else{foreach($v as &$item)$replace($item);unset($item);}}elseif(is_string($v)){$v=str_replace('ND_ASSETS/',ND_WORKSHOP_URL.'assets/',$v);}};
    $replace($template['content']);$id=wp_insert_post(['post_type'=>'page','post_status'=>'publish','comment_status'=>'closed','post_title'=>'خانه‌ی ناردون','post_name'=>'nardoon-home'],true);if(is_wp_error($id))wp_die(esc_html($id->get_error_message()));
    update_post_meta($id,'_elementor_edit_mode','builder');update_post_meta($id,'_elementor_template_type','wp-page');update_post_meta($id,'_elementor_version',ELEMENTOR_VERSION);update_post_meta($id,'_elementor_data',wp_slash(wp_json_encode($template['content'],JSON_UNESCAPED_UNICODE)));update_post_meta($id,'_wp_page_template','elementor_canvas');update_post_meta($id,'_elementor_page_settings',['hide_title'=>'yes','template'=>'elementor_canvas']);update_option('nardoon_front_page',$id);
    if(!empty($_POST['front'])){update_option('nardoon_previous_front',['show_on_front'=>get_option('show_on_front'),'page_on_front'=>get_option('page_on_front')],false);update_option('show_on_front','page');update_option('page_on_front',$id);}
    if(class_exists('\\Elementor\\Plugin')){\Elementor\Plugin::$instance->files_manager->clear_cache();}
    nd_wc_migrate();
    wp_safe_redirect(admin_url('tools.php?page=nardoon-setup'));exit;
});
add_filter('elementor/frontend/print_google_fonts',function($print){return (int)get_option('nardoon_front_page') && is_page((int)get_option('nardoon_front_page')) ? false : $print;});
add_action('wp_enqueue_scripts',function(){
    if(!is_page((int)get_option('nardoon_front_page')) || !(int)get_option('nardoon_front_page'))return;
    wp_enqueue_style('nardoon-design',ND_WORKSHOP_URL.'assets/app.css',[],'2.4.0');wp_enqueue_style('nardoon-native',ND_WORKSHOP_URL.'native.css',['nardoon-design'],'2.1.1');wp_enqueue_script('nardoon-ui',ND_WORKSHOP_URL.'assets/app.js',[],'2.4.0',true);
    wp_localize_script('nardoon-ui','NardoonConfig',array_merge(['wordpress'=>true,'assetBase'=>ND_WORKSHOP_URL.'assets/','catalogUrl'=>rest_url('nardoon/v1/catalog'),'requestUrl'=>rest_url('nardoon/v1/requests')],nd_shop_config()));
});
add_filter('script_loader_tag',function($tag,$handle){return $handle==='nardoon-ui'?str_replace('<script ','<script type="module" ',$tag):$tag;},10,2);
// Replace only the previous unmodified stock menu, never a customized header.
add_action('admin_init', function() {
    $id = (int) get_option('nardoon_front_page');
    if (!$id || !current_user_can('edit_post', $id) || get_post_meta($id, '_nd_menu_211', true)) return;
    $page = json_decode(get_post_meta($id, '_elementor_data', true), true);
    if (!isset($page[0]['elements']) || !is_array($page[0]['elements'])) return;
    foreach ($page[0]['elements'] as &$widget) {
        $original = $widget['settings']['html'] ?? '';
        $fingerprint = hash('sha256', str_replace(ND_WORKSHOP_URL.'assets/','ND_ASSETS/',$original));
        if (($widget['widgetType'] ?? '') !== 'html' || !in_array($fingerprint, ['34a1cb2463b01ed615bdb082b034de92d80697d8f5aa02e554c3f9256f19037b','3aa5007f832a1ca1a77ae911ca213e34c1ac94f6a04fadd2c7446f4bb2736da3','907ac8bf568817ceb35a72798f147f3dfc3d14f3ff09deab791e60fb5daba974','2164c8cf573fab18b0b2aa98394b67f07669947baa47e214569f258fe98ce095','9ae8e0cfef9261232f24a0e2968bb03bf87ee31044f4b3b330de8ac9a4c1898a'],true)) continue;
        $kit = json_decode(file_get_contents(ND_WORKSHOP_DIR.'home.elementor.json'), true);
        $menu = $kit['content'][0]['elements'][0]['settings']['html'] ?? '';
        if (!$menu) return;
        $widget['settings']['html'] = str_replace('ND_ASSETS/', ND_WORKSHOP_URL.'assets/', $menu);
        $widget['settings']['_css_classes'] = implode(' ',array_unique(array_filter(explode(' ',($widget['settings']['_css_classes'] ?? '').' nd-nav-widget'))));
        update_post_meta($id, '_elementor_data', wp_slash(wp_json_encode($page, JSON_UNESCAPED_UNICODE)));
        delete_post_meta($id, '_elementor_css');
        delete_post_meta($id, '_elementor_element_cache');
        break;
    }
    unset($widget);
    update_post_meta($id, '_nd_menu_211', '1');
});
// Add the new card to an existing Elementor album without rebuilding the page.
function nd_upgrade_couples(){
    if(!is_user_logged_in())return;
    $id=(int)get_option('nardoon_front_page');
    if(!$id||!current_user_can('edit_post',$id)||get_post_meta($id,'_nd_couples_210',true))return;
    if(!term_exists('couples','nardoon_family'))wp_insert_term('زوج‌های ناردون','nardoon_family',['slug'=>'couples']);
    $raw=get_post_meta($id,'_elementor_data',true);$page=json_decode($raw,true);if(!is_array($page))return;
    $kit=json_decode(file_get_contents(ND_WORKSHOP_DIR.'home.elementor.json'),true);
    $find=function($nodes)use(&$find){foreach($nodes as $n){if(in_array('tone-honey',explode(' ',$n['settings']['css_classes']??''),true))return $n;if(!empty($n['elements'])&&($card=$find($n['elements'])))return $card;}return null;};
    $card=$find($kit['content']??[]);if(!$card)return;
    $changed=false;$found=false;
    $insert=function(&$nodes)use(&$insert,&$card,&$changed,&$found){foreach($nodes as &$n){
        if(in_array('family-grid',explode(' ',$n['settings']['css_classes']??''),true)){
            $at=null;foreach($n['elements'] as $i=>$child){$json=wp_json_encode($child);if(strpos($json,'#nd-family-couples')!==false){$found=true;return;}if(strpos($json,'#nd-family-grandfathers')!==false||strpos($json,'#nd-family-grandmothers')!==false)$at=$i+1;}
            if($at===null)continue;
            $attachment=nd_import_asset('couple-keepsake.webp','دو قاب یادگاری از زوج‌های ناردون');
            foreach($card['elements']as &$w)if(($w['widgetType']??'')==='image')$w['settings']['image']=is_wp_error($attachment)?['url'=>ND_WORKSHOP_URL.'assets/images/couple-keepsake.webp','id'=>'']:['url'=>wp_get_attachment_url($attachment),'id'=>$attachment];unset($w);
            array_splice($n['elements'],$at,0,[$card]);$changed=$found=true;return;
        }
        if(!empty($n['elements']))$insert($n['elements']);if($found)return;
    }unset($n);};$insert($page);
    if($changed){if(!update_post_meta($id,'_elementor_data',wp_slash(wp_json_encode($page,JSON_UNESCAPED_UNICODE)),$raw))return;delete_post_meta($id,'_elementor_element_cache');delete_post_meta($id,'_elementor_css');}
    if($found)update_post_meta($id,'_nd_couples_210','1');
}
add_action('wp_loaded','nd_upgrade_couples');
// Update only stock media in the two requested places, not customized photos.
function nd_refresh_album_visuals(){
    $id=(int)get_option('nardoon_front_page');
    if(!$id||!current_user_can('edit_post',$id)||get_post_meta($id,'_nd_art_220',true))return;
    $raw=get_post_meta($id,'_elementor_data',true);$page=json_decode($raw,true);if(!is_array($page))return;
    $slots=['tone-honey'=>[['couples.webp'],'couple-keepsake.webp','دو قاب یادگاری از زوج‌های ناردون'],'story-illustration'=>[['sewing.webp','hand-stitching.webp'],'pomegranate-stitches.webp','تصویرسازی آبرنگیِ حلقهٔ گلدوزی با نقش انار، نخ و قیچی خیاطی']];$changed=false;
    $walk=function(&$nodes,$inside='')use(&$walk,$slots,&$changed){foreach($nodes as &$node){
        $slot=$inside;$classes=explode(' ',$node['settings']['css_classes']??'');foreach(array_keys($slots)as$class)if(in_array($class,$classes,true))$slot=$class;
        if($slot&&($node['widgetType']??'')==='image'){
            list($old_files,$new,$label)=$slots[$slot];$image=$node['settings']['image']??[];$original=false;
            foreach($old_files as $old){$old_id=(int)get_option('nd_asset_'.md5($old));if(($old_id&&(int)($image['id']??0)===$old_id)||(($image['url']??'')===ND_WORKSHOP_URL.'assets/images/'.$old)){$original=true;break;}}
            if($original){
                $media=nd_import_asset($new,$label);$image['id']=is_wp_error($media)?'':$media;$image['url']=is_wp_error($media)?ND_WORKSHOP_URL.'assets/images/'.$new:wp_get_attachment_url($media);
                $node['settings']['image']=$image;$changed=true;
            }
        }
        if(!empty($node['elements']))$walk($node['elements'],$slot);
    }unset($node);};$walk($page);
    if($changed){if(!update_post_meta($id,'_elementor_data',wp_slash(wp_json_encode($page,JSON_UNESCAPED_UNICODE)),$raw))return;delete_post_meta($id,'_elementor_element_cache');delete_post_meta($id,'_elementor_css');}
    update_post_meta($id,'_nd_art_220','1');
}
add_action('wp_loaded','nd_refresh_album_visuals',20);
register_activation_hook(__FILE__,'nd_refresh_album_visuals');
add_action('wp_footer',function(){if((int)get_option('nardoon_front_page') && is_page((int)get_option('nardoon_front_page')))echo '<div id="nardoon-interactions" dir="rtl"></div>';},5);
add_action('rest_api_init',function(){
    register_rest_route('nardoon/v1','/catalog',['methods'=>'GET','permission_callback'=>'__return_true','callback'=>function(){
        $families=json_decode(file_get_contents(ND_WORKSHOP_DIR.'families.json'),true);$dolls=[];$posts=get_posts(['post_type'=>'nardoon_doll','post_status'=>'publish','posts_per_page'=>-1,'orderby'=>'ID','order'=>'ASC']);
        foreach($posts as $p){$terms=wp_get_post_terms($p->ID,'nardoon_family');$dolls[]=['id'=>$p->ID,'slug'=>$p->post_name,'title'=>$p->post_title,'family_id'=>!is_wp_error($terms)&&$terms?$terms[0]->slug:'grandmothers','description'=>wp_strip_all_tags($p->post_content),'image'=>get_the_post_thumbnail_url($p->ID,'full')?:ND_WORKSHOP_URL.'assets/images/grandmother.webp','image_alt'=>get_post_meta(get_post_thumbnail_id($p->ID),'_wp_attachment_image_alt',true)?:$p->post_title,'tags'=>['دست‌ساز','ناردون']];}
        return rest_ensure_response(['families'=>$families,'dolls'=>nd_shop_album($dolls)]);}]);
    register_rest_route('nardoon/v1','/requests',[['methods'=>'POST','permission_callback'=>'__return_true','callback'=>'nd_receive'],['methods'=>'GET','permission_callback'=>'__return_true','callback'=>'nd_receipt']]);
});
function nd_receive($r){
    $b=$r->get_json_params();$name=sanitize_text_field($b['name']??'');$phone=preg_replace('/[\s\-()]/','',strtr((string)($b['phone']??''),['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']));$phone=preg_replace('/^\+98/','0',$phone);$message=sanitize_textarea_field($b['message']??'');$kind=($b['kind']??'')==='message'?'message':'order';
    $len=function($s){return function_exists('mb_strlen')?mb_strlen($s):preg_match_all('/./us',$s,$m);};
    if(!empty($b['website']) || $len($name)<2 || $len($name)>80 || !preg_match('/^09\d{9}$/D',$phone) || $len($message)<10 || $len($message)>2000)return new WP_REST_Response(['error'=>'نام، شمارهٔ همراه و توضیحات را بررسی کنید.'],400);
    $rate='nd_msg_'.md5($phone);if((int)get_transient($rate)>=4)return new WP_REST_Response(['error'=>'لطفاً ده دقیقه دیگر دوباره تلاش کنید.'],429);
    $token=wp_generate_uuid4();$subject=sanitize_text_field($b['subject']??'');$post=wp_insert_post(['post_title'=>($kind==='order'?'سفارش: ':'پیام: ').$name,'post_content'=>"نام: $name\nشمارهٔ همراه: $phone\nموضوع: $subject\n\n$message\n\nکد پیگیری: ".strtoupper(substr($token,0,8)),'post_type'=>'nardoon_request','post_status'=>'private'],true);
    if(is_wp_error($post))return new WP_REST_Response(['error'=>'ثبت پیام ممکن نشد.'],503);update_post_meta($post,'_nd_token',$token);update_post_meta($post,'_nd_kind',$kind);set_transient($rate,(int)get_transient($rate)+1,600);
    return new WP_REST_Response(['id'=>$token,'status'=>'new','kind'=>$kind,'created_at'=>get_post_time('c',true,$post)],201);
}
function nd_receipt($r){$id=sanitize_text_field($r->get_param('id'));if(!wp_is_uuid($id))return new WP_REST_Response(['error'=>'کد معتبر نیست.'],400);$posts=get_posts(['post_type'=>'nardoon_request','post_status'=>'private','meta_key'=>'_nd_token','meta_value'=>$id,'posts_per_page'=>1]);if(!$posts)return new WP_REST_Response(['error'=>'درخواست پیدا نشد.'],404);$p=$posts[0];$res=new WP_REST_Response(['id'=>$id,'status'=>get_post_meta($p->ID,'_nd_handling',true)?:'new','kind'=>get_post_meta($p->ID,'_nd_kind',true),'created_at'=>get_post_time('c',true,$p)]);$res->header('Cache-Control','no-store');return $res;}
