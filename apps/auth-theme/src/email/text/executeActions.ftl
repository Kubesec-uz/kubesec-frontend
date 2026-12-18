<#ftl output_format="plainText">
<#assign actions = requiredActions![]>
<#assign verify = actions?seq_contains("VERIFY_EMAIL")>
<#assign password = actions?seq_contains("UPDATE_PASSWORD")>
<#assign expires = linkExpirationFormatter(linkExpiration)>
<#if verify && password && actions?size == 2>
<#assign title = msg("ksInviteTitle") text = msg("ksInviteText") ignore = msg("ksInviteIgnore")>
<#elseif verify && actions?size == 1>
<#assign title = msg("ksVerifyTitle") text = msg("ksVerifyText") ignore = msg("ksVerifyIgnore")>
<#elseif password && actions?size == 1>
<#assign title = msg("ksResetTitle") text = msg("ksResetText") ignore = msg("ksResetIgnore")>
<#else>
<#assign names><#list actions as action>${msg("requiredAction.${action}")}<#sep>, </#sep></#list></#assign>
<#assign title = msg("ksActionsTitle") text = msg("ksActionsText", names) ignore = msg("ksActionsIgnore")>
</#if>
${title}

${text}

${link}

${msg("ksExpires", expires)}

${ignore}
