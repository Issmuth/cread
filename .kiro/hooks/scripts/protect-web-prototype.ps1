# PreToolUse guard: asks for confirmation before any tool call that would modify
# the reference web prototype (the `design` workspace root, or any `web-prototype/` folder).
# Reads the hook event JSON from stdin and scans it as text, so it does not depend
# on the exact payload shape.

$raw = [Console]::In.ReadToEnd()
if (-not $raw) { exit 0 }

# Normalize JSON-escaped and Windows backslashes to forward slashes for matching.
$text = $raw.ToLowerInvariant().Replace('\\', '/').Replace('\', '/')

$protected = '(projects/cread/design|(^|[/"\s])web-prototype)(/|"|\s|$)'
if ($text -notmatch $protected) { exit 0 }

# File-editing tools always count as a write. Shell commands only count when they
# contain a mutating verb, so reads (Get-Content, ls, cat) of the prototype stay allowed.
$isShell = $text -match '"(tool_name|toolname|name)"\s*:\s*"(execute_pwsh|execute_bash|shell|bash)"'
if ($isShell) {
    $mutating = '(set-content|add-content|out-file|remove-item|move-item|rename-item|copy-item|new-item|clear-content|\brm\b|\bdel\b|\bmv\b|\bcp\b|\bren\b|\bmkdir\b|\btouch\b|\bsed\s+-i|>>?|git\s+(checkout|restore|reset|clean|mv|rm|apply|stash))'
    if ($text -notmatch $mutating) { exit 0 }
}

$decision = @{
    hookSpecificOutput = @{
        permissionDecision       = 'ask'
        permissionDecisionReason = 'This change targets the reference web prototype (design/ or web-prototype/), which should stay read-only. Approve only if you intend to edit the reference.'
    }
} | ConvertTo-Json -Compress -Depth 4

Write-Output $decision
exit 0
