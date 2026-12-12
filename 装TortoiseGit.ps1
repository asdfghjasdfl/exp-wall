# 安装 TortoiseGit 并完成基础配置（需要管理员权限，脚本会自动弹 UAC 提权）
#
# 用法：在文件资源管理器里右键本文件 →“使用 PowerShell 运行”
#      或在普通 PowerShell 里执行：
#      powershell -NoProfile -ExecutionPolicy Bypass -File .\装TortoiseGit.ps1
#
# 可选参数：
#   -RestartExplorer   装完后重启资源管理器，让图标覆盖立刻生效
#   -Force             已安装也重新安装一遍

param(
  [switch]$RestartExplorer,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

function Test-Admin {
  $id = [Security.Principal.WindowsIdentity]::GetCurrent()
  $p = New-Object Security.Principal.WindowsPrincipal($id)
  return $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# ---------- 1. 自我提权 ----------
if (-not (Test-Admin)) {
  Write-Host '需要管理员权限，正在请求提权（屏幕上会弹出“用户账户控制”，请点“是”）...' -ForegroundColor Yellow
  $argList = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`"")
  if ($RestartExplorer) { $argList += '-RestartExplorer' }
  if ($Force) { $argList += '-Force' }
  try {
    Start-Process -FilePath 'powershell.exe' -ArgumentList $argList -Verb RunAs
  } catch {
    Write-Host '提权被取消。请右键本文件 →“使用 PowerShell 运行”，或在管理员 PowerShell 里重新执行。' -ForegroundColor Red
    exit 1
  }
  return
}

$tgExe = 'C:\Program Files\TortoiseGit\bin\TortoiseGitProc.exe'

# ---------- 2. 检查是否已安装 ----------
if ((Test-Path $tgExe) -and -not $Force) {
  Write-Host 'TortoiseGit 已经装好了，跳过安装步骤。' -ForegroundColor Green
} else {
  $msi = Join-Path $PSScriptRoot 'installers\TortoiseGit-2.19.1.0-64bit.msi'
  if (-not (Test-Path $msi)) {
    Write-Host "找不到安装包：$msi" -ForegroundColor Red
    Write-Host '先下载：https://download.tortoisegit.org/tgit/2.19.0.0/TortoiseGit-2.19.1.0-64bit.msi' -ForegroundColor Yellow
    Write-Host '放到 installers\ 目录后再运行本脚本。'
    exit 1
  }

  Write-Host "正在静默安装 TortoiseGit 2.19.1.0 ..." -ForegroundColor Cyan
  $msiArgs = @('/i', "`"$msi`"", '/qn', '/norestart')
  $proc = Start-Process msiexec.exe -ArgumentList $msiArgs -Wait -PassThru
  # 0 = 成功，3010 = 成功但需重启
  if ($proc.ExitCode -ne 0 -and $proc.ExitCode -ne 3010) {
    Write-Host "安装失败，msiexec 退出码 $($proc.ExitCode)" -ForegroundColor Red
    exit 1
  }
  Write-Host '安装完成。' -ForegroundColor Green
}

# ---------- 3. 基础配置 ----------
# 3.1 界面语言：安装包自带中文语言文件时，切成简体中文
$langDir = 'C:\Program Files\TortoiseGit\Languages'
$zhFiles = @()
if (Test-Path $langDir) {
  $zhFiles = Get-ChildItem $langDir -Filter '*.dll' |
    Where-Object { $_.Name -match 'zh|CHS|chinese' } |
    Select-Object -ExpandProperty Name
}
$settingsKey = 'HKCU:\Software\TortoiseGit'
if (-not (Test-Path $settingsKey)) { New-Item -Path $settingsKey -Force | Out-Null }

if ($zhFiles.Count -gt 0) {
  New-ItemProperty -Path $settingsKey -Name 'LanguageID' -Value 2052 -PropertyType DWord -Force | Out-Null
  Write-Host "已把界面语言设为简体中文（检测到 $($zhFiles -join ', ')）。" -ForegroundColor Green
} else {
  Write-Host '安装包里没有找到中文语言文件，界面保持默认英文。' -ForegroundColor Yellow
  Write-Host '如需中文：右键任意文件夹 → TortoiseGit → Settings → General → Language 里切换。' -ForegroundColor Yellow
}

# 3.2 让 TortoiseGit 用系统 Git（C:\Program Files\Git），并确认全局身份信息
$git = (Get-Command git -ErrorAction SilentlyContinue)
if ($git) {
  Write-Host "TortoiseGit 会自动使用：$($git.Source)" -ForegroundColor Green
} else {
  Write-Host '没找到 git.exe，TortoiseGit 首次启动时会提示你指定 Git 路径。' -ForegroundColor Yellow
}
$userName = git config --global user.name 2>$null
$userEmail = git config --global user.email 2>$null
if ($userName -and $userEmail) {
  Write-Host "Git 提交身份：$userName <$userEmail>" -ForegroundColor Green
} else {
  Write-Host 'Git 提交身份还没设置，执行：' -ForegroundColor Yellow
  Write-Host '  git config --global user.name "你的名字"'
  Write-Host '  git config --global user.email "你的邮箱"'
}

# 3.3 图标覆盖（Explorer 中看到绿勾/红叹号）
Write-Host ''
Write-Host '图标覆盖需要资源管理器重新加载一次才会出现。' -ForegroundColor Cyan
if ($RestartExplorer) {
  Write-Host '正在重启资源管理器...' -ForegroundColor Cyan
  Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 2
  if (-not (Get-Process -Name explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }
  Write-Host '资源管理器已重启。' -ForegroundColor Green
} else {
  Write-Host '想立刻生效：重新运行本脚本时加上 -RestartExplorer，或注销/重启一次。' -ForegroundColor Yellow
}

# ---------- 4. 收尾 ----------
Write-Host ''
Write-Host '完成。可以在任意文件夹空白处右键，看到 “Git Clone / Git Commit” 等菜单项。' -ForegroundColor Green
Write-Host '想改界面、差异工具、覆盖图标等设置：右键 → TortoiseGit → Settings。' -ForegroundColor Green
Start-Sleep -Seconds 3
