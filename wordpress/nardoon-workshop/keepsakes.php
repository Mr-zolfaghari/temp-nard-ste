<?php
if(!defined('ABSPATH'))exit;

// The owner supplies these public profile addresses. Empty fields use sharing,
// not guessed accounts. Strip tracking parameters and reject unrelated hosts.
function nd_footer_profile($raw,$network){
    if(!is_string($raw)||strlen($raw)>240)throw new InvalidArgumentException('نشانی شبکهٔ اجتماعی معتبر نیست.');
    $raw=trim($raw);if($raw==='')return '';
    $ig=$network==='instagram';$host=$ig?'www.instagram.com':'t.me';
    $url=wp_parse_url(substr($raw,0,1)==='@'?'https://'.$host.'/'.substr($raw,1):$raw);
    if(!$url||strtolower($url['scheme']??'')!=='https'||!in_array(strtolower($url['host']??''),$ig?['instagram.com','www.instagram.com']:['t.me','telegram.me'],true)||isset($url['user'])||isset($url['pass'])||(isset($url['port'])&&(int)$url['port']!==443)||!preg_match($ig?'~^/([a-z0-9._]{1,30})/?$~iD':'~^/([a-z][a-z0-9_]{3,31})/?$~iD',$url['path']??'',$m)||preg_match('~^(share|proxy|login|accounts|direct|explore|reels?|stories)$~iD',$m[1]))throw new InvalidArgumentException('لینک عمومی یا شناسهٔ معتبر همان شبکه را وارد کنید.');
    return 'https://'.$host.'/'.$m[1].($ig?'/':'');
}
function nd_footer_profiles(){
    $stored=(array)get_option('nd_footer_profiles',[]);$result=[];
    foreach(['instagram','telegram'] as $n){try{$result[$n.'_url']=nd_footer_profile($stored[$n.'_url']??'',$n);}catch(InvalidArgumentException $e){$result[$n.'_url']='';}}
    return $result;
}
add_filter('the_content',function($html){
    if(strpos($html,'nd-thread-footer')===false||!is_page((int)get_option('nardoon_front_page')))return $html;
    $profiles=nd_footer_profiles();return preg_replace_callback('~<footer\b[^>]*class="nd-thread-footer"[^>]*>.*?</footer>~s',function($m)use($profiles){
        $out=$m[0];foreach(['instagram'=>'اینستاگرام','telegram'=>'تلگرام']as$n=>$label){$url=$profiles[$n.'_url'];if(!$url)continue;$out=str_replace(['href="#nd-social-'.$n.'"','aria-label="اشتراک‌گذاری ناردون در '.$label.'"'],['href="'.esc_url($url).'" target="_blank" rel="noopener noreferrer"','aria-label="صفحهٔ ناردون در '.$label.'"'],$out);}return $out;
    },$html);
},101);

// Replace only the previous stock footer/decorations. Preserve existing section
// copy, both working form links, Elementor widget IDs and hand-edited footers.
function nd_upgrade_keepsake_sections(){
    $id=(int)get_option('nardoon_front_page');if(!$id||!current_user_can('edit_post',$id)||get_post_meta($id,'_nd_keepsakes_240',true))return;
    $raw=get_post_meta($id,'_elementor_data',true);$page=json_decode($raw,true);$kit=json_decode(file_get_contents(ND_WORKSHOP_DIR.'home.elementor.json'),true);
    if(!is_array($page)||empty($kit['content'][0]['elements']))return;
    $new_footer='';$invitation=null;
    foreach($kit['content'][0]['elements'] as $node){if(strpos($node['settings']['html']??'','<footer class="nd-thread-footer"')!==false)$new_footer=$node['settings']['html'];if(in_array('nd-letterbox',explode(' ',$node['settings']['css_classes']??''),true))$invitation=$node;}
    if(!$new_footer||!$invitation)return;
    $changed=false;
    $walk=function(&$nodes)use(&$walk,&$changed,$new_footer,$invitation){foreach($nodes as &$n){
        $s=$n['settings']??[];$classes=explode(' ',$s['css_classes']??'');
        if(($n['widgetType']??'')==='html' && hash('sha256',$s['html']??'')==='28b68bffdca7c5cbf6adb18de6baf9c8feb7960a463a2cfa01e520bc3d9a5ecc'){$n['settings']['html']=$new_footer;$changed=true;continue;}
        if(in_array('nd-share-strip',$classes,true)&&!in_array('nd-letterbox',$classes,true)){
            $n['settings']['css_classes']=trim($s['css_classes'].' nd-letterbox');$changed=true;
            foreach($n['elements'] as &$child){$cs=$child['settings']??[];
                if(($child['widgetType']??'')==='html'&&hash('sha256',$cs['html']??'')==='3d97646d4e53277db89ae2e21059f04b69bab41ddf8256f687eca9ed5e404d69'){$child['settings']['html']=str_replace('ND_ASSETS/',ND_WORKSHOP_URL.'assets/',$invitation['elements'][0]['settings']['html']);$child['settings']['_css_classes']=trim(($cs['_css_classes']??'').' nd-letter-art');}
                if(in_array('nd-contact-copy',explode(' ',$cs['css_classes']??''),true)&&strpos(wp_json_encode($child['elements']),'nd-letter-eyebrow')===false){$kicker=$invitation['elements'][1]['elements'][0];$kicker['id']=substr(wp_generate_uuid4(),0,7);array_unshift($child['elements'],$kicker);}
            }unset($child);
        }
        if(!empty($n['elements']))$walk($n['elements']);
    }unset($n);};$walk($page);
    if($changed){if(!update_post_meta($id,'_elementor_data',wp_slash(wp_json_encode($page,JSON_UNESCAPED_UNICODE)),$raw))return;delete_post_meta($id,'_elementor_element_cache');delete_post_meta($id,'_elementor_css');clean_post_cache($id);}
    update_post_meta($id,'_nd_keepsakes_240','1');
}
add_action('wp_loaded','nd_upgrade_keepsake_sections',24);register_activation_hook(ND_WORKSHOP_DIR.'nardoon-workshop.php','nd_upgrade_keepsake_sections');
