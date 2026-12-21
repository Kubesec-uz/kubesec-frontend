<#--
  Sent when core-api asks a person to do something through a link. The wording follows the
  requested actions: confirm the e-mail (after registration), choose a password (reset by
  support), or both (an invitation). Anything else gets the general wording.
-->
<#import "template.ftl" as layout>
<#assign actions = requiredActions![]>
<#assign verify = actions?seq_contains("VERIFY_EMAIL")>
<#assign password = actions?seq_contains("UPDATE_PASSWORD")>
<#assign expires = linkExpirationFormatter(linkExpiration)>
<#if verify && password && actions?size == 2>
<@layout.action title=msg("ksInviteTitle") text=msg("ksInviteText") button=msg("ksInviteButton") link=link expires=expires ignore=msg("ksInviteIgnore") />
<#elseif verify && actions?size == 1>
<@layout.action title=msg("ksVerifyTitle") text=msg("ksVerifyText") button=msg("ksVerifyButton") link=link expires=expires ignore=msg("ksVerifyIgnore") />
<#elseif password && actions?size == 1>
<@layout.action title=msg("ksResetTitle") text=msg("ksResetText") button=msg("ksResetButton") link=link expires=expires ignore=msg("ksResetIgnore") />
<#else>
<#-- A plain string: output captured by an assign block would be HTML markup here, and msg() prints
     such a value as "markupOutput(format=HTML, …)". -->
<#assign names = actions?map(action -> msg("requiredAction." + action))?join(", ")>
<@layout.action title=msg("ksActionsTitle") text=msg("ksActionsText", names) button=msg("ksActionsButton") link=link expires=expires ignore=msg("ksActionsIgnore") />
</#if>
