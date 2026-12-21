<#--
  The frame of every e-mail: site name, one card, footer. Tables and inline styles only, because
  mail programs ignore most CSS. Colours are the design tokens (packages/tokens). The e-mails are
  white, so the wordmark is the v2.4 Logo board's light version: "KubeSec" #07090F, ".uz" #078A57
  (frontend D-18.2, which replaces the dark e-mails of D-17.1). The words come from
  messages/messages_<locale>.properties; `locale` is the language the server chose for the e-mail.
-->
<#macro emailLayout>
<!DOCTYPE html>
<html lang="${locale.language}" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>KubeSec.uz</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFFFF;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
  <tr><td style="padding:0 4px 20px;font-family:'Space Grotesk',Inter,Arial,sans-serif;font-size:22px;font-weight:700;color:#07090F;">KubeSec<span style="color:#078A57;">.uz</span></td></tr>
  <tr><td style="padding:28px 32px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:14px;font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.6;color:#4B5563;">
    <#nested>
  </td></tr>
  <tr><td style="padding:20px 4px 0;font-family:Inter,Arial,sans-serif;font-size:13px;line-height:1.5;color:#6B7280;">${msg("ksFooter")}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>
</#macro>

<#-- A designed e-mail: title, text, one button, the link in full, when it expires, what to do if unexpected. -->
<#macro action title text button link expires ignore>
<@emailLayout>
    <h1 style="margin:0 0 12px;font-family:'Space Grotesk',Inter,Arial,sans-serif;font-size:24px;line-height:1.25;font-weight:700;color:#07090F;">${title}</h1>
    <p style="margin:0 0 20px;">${text}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;"><tr>
      <td style="border-radius:999px;background-color:#60A5FA;background-image:linear-gradient(90deg,#60A5FA,#34D399);">
        <a href="${link}" style="display:inline-block;padding:13px 28px;font-family:Inter,Arial,sans-serif;font-size:15px;font-weight:600;color:#07090F;text-decoration:none;">${button}</a>
      </td>
    </tr></table>
    <p style="margin:0 0 6px;font-size:13px;color:#6B7280;">${msg("ksLinkHelp")}</p>
    <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${link}" style="color:#2563EB;">${link}</a></p>
    <p style="margin:0 0 6px;font-size:13px;color:#6B7280;">${msg("ksExpires", expires)}</p>
    <p style="margin:0;font-size:13px;color:#6B7280;">${ignore}</p>
</@emailLayout>
</#macro>
