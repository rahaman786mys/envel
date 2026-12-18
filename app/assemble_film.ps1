$ff = 'C:\Users\rhmna\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe'
$root = 'C:\Users\rhmna\envel\repo\app'
$foot = Get-ChildItem "$root\footage" -Filter *.webm | Select-Object -First 1
$mp4 = "$root\footage\live-capture.mp4"
& $ff -y -hide_banner -loglevel error -i $foot.FullName -vf "fps=30,scale=1920:1080" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p $mp4
if ($LASTEXITCODE -ne 0) { throw "webm convert failed" }

$audio = "$root\footage\audio"
$args = @(
  '-y','-hide_banner','-loglevel','error',
  '-loop','1','-t','3','-i',"$root\cards\title.png",
  '-i',$mp4,
  '-loop','1','-t','9','-i',"$root\cards\end.png"
)
foreach ($n in 'n1','n2','n3','n4','n5','n6','n7') { $args += @('-i', "$audio\$n.mp3") }

$delays = 3200, 8850, 17000, 28950, 33900, 43750, 51900
$fc = '[0:v]fps=30,format=yuv420p[v0];[1:v]fps=30,format=yuv420p[v1];[2:v]fps=30,format=yuv420p[v2];[v0][v1][v2]concat=n=3:v=1:a=0[v];'
for ($i = 0; $i -lt 7; $i++) {
  $fc += "[$($i+3):a]aresample=48000,adelay=$($delays[$i])|$($delays[$i])[a$i];"
}
$fc += '[a0][a1][a2][a3][a4][a5][a6]amix=inputs=7:normalize=0,apad=whole_dur=57.4,alimiter=limit=0.9[a]'
$args += @('-filter_complex', $fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', "$root\ENVEL-draft-film.mp4")
& $ff @args
if ($LASTEXITCODE -ne 0) { throw "assembly failed" }
Write-Output "film ok"
