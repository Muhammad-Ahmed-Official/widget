<?php
/**
 * Plugin Name: AI Chat Widget
 * Description: Adds your AI chatbot to every page.
 * Version: 1.0.0
 * Requires at least: 6.3
 */

defined( 'ABSPATH' ) || exit;

add_action( 'admin_init', function () {
	register_setting( 'ai_chat_widget', 'ai_chat_widget_server', array( 'sanitize_callback' => 'esc_url_raw' ) );
	register_setting( 'ai_chat_widget', 'ai_chat_widget_site', array( 'sanitize_callback' => 'sanitize_key' ) );
} );

add_action( 'admin_menu', function () {
	add_options_page( 'AI Chat Widget', 'AI Chat Widget', 'manage_options', 'ai-chat-widget', function () {
		?>
		<div class="wrap">
			<h1>AI Chat Widget</h1>
			<form method="post" action="options.php">
				<?php settings_fields( 'ai_chat_widget' ); ?>
				<table class="form-table">
					<tr>
						<th><label for="ai_chat_widget_server">Server address</label></th>
						<td><input type="url" class="regular-text" id="ai_chat_widget_server" name="ai_chat_widget_server" placeholder="https://" value="<?php echo esc_attr( get_option( 'ai_chat_widget_server' ) ); ?>"></td>
					</tr>
					<tr>
						<th><label for="ai_chat_widget_site">Chatbot id</label></th>
						<td><input type="text" class="regular-text" id="ai_chat_widget_site" name="ai_chat_widget_site" value="<?php echo esc_attr( get_option( 'ai_chat_widget_site' ) ); ?>"></td>
					</tr>
				</table>
				<?php submit_button(); ?>
			</form>
		</div>
		<?php
	} );
} );

add_action( 'wp_enqueue_scripts', function () {
	$server = untrailingslashit( get_option( 'ai_chat_widget_server', '' ) );
	$site   = get_option( 'ai_chat_widget_site', '' );
	if ( ! $server || ! $site ) {
		return;
	}
	wp_enqueue_script( 'ai-chat-widget', $server . '/widget.js', array(), null, array( 'strategy' => 'async', 'in_footer' => true ) );
	$config = wp_json_encode( array( 'site' => $site, 'api' => $server ) );
	wp_add_inline_script( 'ai-chat-widget', 'window.ChatWidgetConfig = ' . $config . ';', 'before' );
} );
