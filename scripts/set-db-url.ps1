# 把 Supabase 连接串填进 .env.local
# 用法（在你自己的终端里，项目目录下执行）：
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\set-db-url.ps1
#
# 支持两种方式提供连接串：
#   A. 先在 Supabase 页面点"复制"，把连接串放进剪贴板，再运行本脚本（推荐）
#   B. 运行后按提示手动粘贴一行
# 密码用隐藏输入读取，不回显、不进历史、不经过网络。

$ErrorActionPreference = 'Stop'

$root    = Split-Path $PSScriptRoot -Parent
$envPath = Join-Path $root '.env.local'

if (-not (Test-Path $envPath)) {
    throw "找不到 .env.local: $envPath"
}

# ── 1. 取连接串：优先剪贴板 ────────────────────────────────
$text = ''
try {
    $clip = Get-Clipboard -Raw
    if ($clip -and $clip -match 'postgresql://') {
        $text = $clip
        Write-Host ''
        Write-Host '已从剪贴板读到连接串。' -ForegroundColor Green
    }
} catch {
    # 剪贴板不可用时忽略，走手动输入
}

if (-not $text) {
    Write-Host ''
    Write-Host '第 1 步 / 共 2 步' -ForegroundColor Cyan
    Write-Host '把 Supabase 的连接串粘贴过来，然后回车。'
    Write-Host '  位置: 项目页右上角 Connect -> Connection string -> URI'
    Write-Host '  （只粘 postgresql:// 那一串，别粘 DATABASE_URL= 前缀也行，脚本会自动处理）'
    Write-Host ''
    $text = Read-Host '连接串'
}

# ── 2. 从文本里抠出 URL ───────────────────────────────────
$m = [regex]::Match($text, 'postgresql://[^\s"'']+')
if (-not $m.Success) {
    throw '没找到 postgresql:// 开头的连接串，请重新复制。'
}
$uri = $m.Value.Trim()

Write-Host ''
Write-Host ('识别到的连接串: ' + ($uri -replace '(://[^:]+:)[^@]+@', '$1***@')) -ForegroundColor DarkGray

# ── 3. 处理密码 ───────────────────────────────────────────
$hasPlaceholder = ($uri -match '\[YOUR[-_]PASSWORD\]')

if ($hasPlaceholder) {
    Write-Host ''
    Write-Host '第 2 步 / 共 2 步' -ForegroundColor Cyan
    $sec = Read-Host '输入数据库密码（输入时不显示，输完按回车）' -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try {
        $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    } finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }

    if ([string]::IsNullOrWhiteSpace($plain)) {
        throw '密码为空，已中止。'
    }

    # 密码若含 @ : / # $ 等字符，必须 URL 编码，否则连接串会被截断
    $encoded = [uri]::EscapeDataString($plain)
    # 用字面量替换，避免正则把密码里的 $ 当成替换引用
    $uri = $uri.Replace('[YOUR-PASSWORD]', $encoded)
    $uri = $uri.Replace('[YOUR_PASSWORD]', $encoded)
} else {
    Write-Host '连接串里没有 [YOUR-PASSWORD] 占位符，视为密码已填好，直接使用。' -ForegroundColor Yellow
}

# ── 4. 推导两条连接串 ─────────────────────────────────────
if ($uri.Contains(':6543/')) {
    $pooled = $uri
    $direct = $uri.Replace(':6543/', ':5432/')
    $direct = $direct.Replace('?pgbouncer=true', '')
    $direct = $direct.Replace('&pgbouncer=true', '')
} elseif ($uri.Contains(':5432/')) {
    $direct = $uri
    $pooled = $uri.Replace(':5432/', ':6543/')
    if ($pooled.Contains('?')) {
        $pooled = $pooled + '&pgbouncer=true'
    } else {
        $pooled = $pooled + '?pgbouncer=true'
    }
} else {
    throw '连接串里既没有 6543 也没有 5432 端口，无法判断，请重新复制。'
}

# ── 5. 写回 .env.local ───────────────────────────────────
$backup = $envPath + '.bak'
Copy-Item $envPath $backup -Force
Write-Host ''
Write-Host "已备份原文件 -> $backup" -ForegroundColor DarkGray

$lines = Get-Content $envPath -Encoding UTF8
$out = @()
foreach ($line in $lines) {
    if ($line -match '^\s*DATABASE_URL\s*=') {
        $out += 'DATABASE_URL="' + $pooled + '"'
    } elseif ($line -match '^\s*DIRECT_URL\s*=') {
        $out += 'DIRECT_URL="' + $direct + '"'
    } else {
        $out += $line
    }
}

# .env.local 不能带 BOM，否则 dotenv 解析首行键名会出错
[System.IO.File]::WriteAllLines($envPath, $out, (New-Object System.Text.UTF8Encoding($false)))

Write-Host ''
Write-Host '写入完成，校验结果（密码显示为 ***）：' -ForegroundColor Green

$raw = Get-Content $envPath -Raw -Encoding UTF8
foreach ($key in @('DATABASE_URL', 'DIRECT_URL')) {
    $pattern = '(?m)^' + $key + '="([^"]*)"'
    $mm = [regex]::Match($raw, $pattern)
    if (-not $mm.Success -or [string]::IsNullOrEmpty($mm.Groups[1].Value)) {
        Write-Host "  $key  空或未找到" -ForegroundColor Red
        continue
    }
    Write-Host ('  ' + $key + ' = ' + ($mm.Groups[1].Value -replace '(://[^:]+:)[^@]+@', '$1***@'))
}

Write-Host ''
Write-Host '核对主机名、端口、用户名，然后回到对话里说一声。' -ForegroundColor Cyan
Write-Host '真实密码只存在于 .env.local 里，屏幕上永远是 ***。' -ForegroundColor DarkGray
