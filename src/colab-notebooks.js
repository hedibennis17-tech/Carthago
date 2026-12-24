// CPU-only Colab notebook templates for CARTHAGO ONE (Phase 5, second wave).
// Each template uses only libraries preinstalled in Google Colab (Python standard
// library, numpy, Pillow, ffmpeg). Nothing is installed, no accelerator is requested,
// no model is run, and files move only through manual upload/download.

const lines = (code) => {
  const parts = code.replace(/^\n/, "").split("\n");
  return parts.map((part, index) => (index < parts.length - 1 ? `${part}\n` : part)).filter((part) => part !== "");
};

export function colabTaskPrelude(notebookId, version) {
  return lines(`
import io, os, json, time, hashlib, zipfile, datetime
from google.colab import files

NOTEBOOK_ID = '${notebookId}'
NOTEBOOK_VERSION = '${version}'
STARTED = time.time()

print('1/2 — Sélectionne le paquet de tâche JSON exporté par CARTHAGO ONE.')
uploaded_task = files.upload()
task_files = [name for name in uploaded_task if name.lower().endswith('.json')]
if len(task_files) != 1:
    raise ValueError('Sélectionne exactement un fichier JSON de tâche.')
TASK_NAME = task_files[0]
TASK = json.loads(uploaded_task[TASK_NAME].decode('utf-8'))
if TASK.get('format') != 'carthago-one-colab-task' or TASK.get('schemaVersion') != 1:
    raise ValueError('Format de tâche CARTHAGO non pris en charge.')
POLICY = TASK.get('policy', {})
if POLICY.get('paidServices') is not False or POLICY.get('accelerator') != 'cpu-only':
    raise ValueError('La politique CPU-only sans service payant doit être respectée.')
if TASK.get('notebook', {}).get('id') != NOTEBOOK_ID:
    raise ValueError('Ce paquet de tâche a été préparé pour un autre notebook.')
TASK_ID = str(TASK.get('taskId', 'task'))
SAFE_TASK_ID = ''.join(c if c.isalnum() or c in '-_' else '-' for c in TASK_ID)[:120]

def sha256(data):
    return hashlib.sha256(data).hexdigest()

def finish(outputs, dependencies, status='completed', error=''):
    result = {
        'format': 'carthago-one-colab-result',
        'schemaVersion': 1,
        'resultId': 'colab-result-' + TASK_ID,
        'createdAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'source': {**TASK.get('project', {}), **TASK.get('episode', {}), 'taskId': TASK_ID, 'notebookId': NOTEBOOK_ID, 'notebookVersion': NOTEBOOK_VERSION, 'scene': TASK.get('scene')},
        'runtime': {'status': status, 'accelerator': 'cpu', 'elapsedSeconds': round(time.time() - STARTED, 2), 'computeUnitsUsed': None, 'model': 'none', 'dependencies': dependencies, 'error': error[:2000]},
        'outputs': outputs,
    }
    result_name = 'carthago-colab-result-' + SAFE_TASK_ID + '.json'
    with open(result_name, 'w', encoding='utf-8') as handle:
        json.dump(result, handle, ensure_ascii=False, indent=2)
    files.download(result_name)
    print('Résultat prêt :', result_name, '— importe-le dans CARTHAGO ONE > Colab AI Compute Lab.')
    return result

print('Paquet validé :', TASK_ID)
`);
}

const AUDIO = `
import wave
import numpy as np

MAX_FILES = 20
print('2/2 — Sélectionne un ou plusieurs fichiers WAV PCM 16 bits (20 au maximum).')
uploaded = files.upload()
reports = []
for name, data in list(uploaded.items())[:MAX_FILES]:
    entry = {'name': os.path.basename(name)[:180], 'sha256': sha256(data), 'bytes': len(data)}
    try:
        if not name.lower().endswith('.wav'):
            raise ValueError('Format non pris en charge : WAV seulement.')
        with wave.open(io.BytesIO(data)) as handle:
            channels, width, rate, frames = handle.getnchannels(), handle.getsampwidth(), handle.getframerate(), handle.getnframes()
            raw = handle.readframes(frames)
        if width != 2:
            raise ValueError('Seuls les WAV PCM 16 bits sont pris en charge.')
        samples = np.frombuffer(raw, dtype='<i2').astype(np.float64)
        if channels > 1:
            samples = samples[: (samples.size // channels) * channels].reshape(-1, channels).mean(axis=1)
        normalized = samples / 32768.0
        peak = float(np.max(np.abs(normalized))) if normalized.size else 0.0
        rms = float(np.sqrt(np.mean(normalized ** 2))) if normalized.size else 0.0
        to_db = lambda value: round(20 * float(np.log10(value)), 2) if value > 0 else None
        window = max(1, int(rate * 0.05))
        blocks = normalized.size // window
        silence_ratio = None
        if blocks:
            block_rms = np.sqrt((normalized[: blocks * window].reshape(blocks, window) ** 2).mean(axis=1))
            silence_ratio = round(float((block_rms < 10 ** (-50 / 20)).mean()), 4)
        entry.update({'durationSeconds': round(frames / rate, 3) if rate else 0, 'sampleRate': rate, 'channels': channels, 'peakDbfs': to_db(peak), 'rmsDbfs': to_db(rms), 'clippingSuspected': peak >= 0.999, 'silenceRatio': silence_ratio})
    except Exception as exc:
        entry['error'] = str(exc)[:300]
    reports.append(entry)

valid = [item for item in reports if 'error' not in item]
report_name = 'carthago-audio-report-' + SAFE_TASK_ID + '.json'
with open(report_name, 'w', encoding='utf-8') as handle:
    json.dump({'taskId': TASK_ID, 'episodeId': TASK['episode']['id'], 'files': reports}, handle, ensure_ascii=False, indent=2)
files.download(report_name)
finish(
    [{'kind': 'report', 'name': report_name, 'summary': f'{len(valid)} fichier(s) WAV analysé(s), {len(reports) - len(valid)} refusé(s). Durée, crête, RMS et part de silence; aucun fichier audio renvoyé.'}],
    ['Python standard library', 'numpy (préinstallé dans Colab)'],
    status='completed' if valid else 'failed',
    error='' if valid else 'Aucun fichier WAV PCM 16 bits valide.',
)
`;

const ANIMATIC = `
DEFAULT_SHOT_SECONDS = 3.0
FPS = 24

print('2/2 — Sélectionne le paquet storyboard JSON exporté depuis Script Studio (Phase 4).')
uploaded = files.upload()
json_files = [name for name in uploaded if name.lower().endswith('.json')]
if len(json_files) != 1:
    raise ValueError('Sélectionne exactement un paquet storyboard JSON.')
exchange = json.loads(uploaded[json_files[0]].decode('utf-8'))
if exchange.get('format') != 'carthago-one-storyboard-exchange' or exchange.get('schemaVersion') != 1:
    raise ValueError('Format de paquet storyboard non pris en charge.')
if exchange.get('source', {}).get('episodeId') != TASK['episode']['id']:
    raise ValueError('Le storyboard ne correspond pas à l’épisode du paquet de tâche.')
shots = exchange.get('shots')
if not isinstance(shots, list) or not 1 <= len(shots) <= 250:
    raise ValueError('Le storyboard doit contenir entre 1 et 250 plans.')

def timecode(seconds):
    total_frames = int(round(seconds * FPS))
    frames = total_frames % FPS
    total_seconds = total_frames // FPS
    return f'{total_seconds // 3600:02d}:{(total_seconds // 60) % 60:02d}:{total_seconds % 60:02d}:{frames:02d}'

ordered = sorted(shots, key=lambda shot: (int(shot.get('sceneNumber') or 0), int(shot.get('shotNumber') or 0)))
timeline, cursor, defaulted = [], 0.0, 0
for shot in ordered:
    try:
        duration = float(shot.get('estimatedDurationSeconds'))
    except (TypeError, ValueError):
        duration = None
    source = 'storyboard'
    if duration is None or not 1 <= duration <= 3600:
        duration, source, defaulted = DEFAULT_SHOT_SECONDS, 'défaut', defaulted + 1
    reference = str(shot.get('imageReference') or '')
    timeline.append({
        'shotId': str(shot.get('id', ''))[:200],
        'sceneNumber': int(shot.get('sceneNumber') or 0),
        'shotNumber': int(shot.get('shotNumber') or 0),
        'startSeconds': round(cursor, 3),
        'durationSeconds': duration,
        'endSeconds': round(cursor + duration, 3),
        'startTimecode': timecode(cursor),
        'endTimecode': timecode(cursor + duration),
        'durationSource': source,
        'imageReference': reference if reference.lower().startswith('https://') else '',
    })
    cursor += duration

archive_name = 'carthago-animatic-' + SAFE_TASK_ID + '.zip'
csv_rows = ['shotId,sceneNumber,shotNumber,startTimecode,endTimecode,durationSeconds,durationSource,imageReference']
for row in timeline:
    values = [row['shotId'], row['sceneNumber'], row['shotNumber'], row['startTimecode'], row['endTimecode'], row['durationSeconds'], row['durationSource'], row['imageReference']]
    csv_rows.append(','.join('"' + str(value).replace('"', '""') + '"' for value in values))
with zipfile.ZipFile(archive_name, 'w', zipfile.ZIP_DEFLATED) as archive:
    archive.writestr('timeline.json', json.dumps({'episodeId': TASK['episode']['id'], 'fps': FPS, 'totalSeconds': round(cursor, 3), 'shots': timeline}, ensure_ascii=False, indent=2))
    archive.writestr('timeline.csv', '\\n'.join(csv_rows) + '\\n')
files.download(archive_name)
finish(
    [{'kind': 'timeline', 'name': archive_name, 'summary': f'{len(timeline)} plan(s), durée totale {cursor:.1f} s à {FPS} i/s; {defaulted} durée(s) par défaut de {DEFAULT_SHOT_SECONDS:g} s. Aucune image générée.'}],
    ['Python standard library'],
)
`;

const imageLoop = (transform, summary, extension, saveArgs) => `
from PIL import Image, ImageOps, ImageEnhance, ImageStat, UnidentifiedImageError

MAX_FILES = 200
SUPPORTED = ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff', '.bmp')
${transform.settings}
print('2/2 — Sélectionne les images à traiter (200 au maximum). Les originaux ne sont pas modifiés.')
uploaded = files.upload()
manifest, used_names = [], set()
archive_name = '${transform.archivePrefix}-' + SAFE_TASK_ID + '.zip'
with zipfile.ZipFile(archive_name, 'w', zipfile.ZIP_DEFLATED) as archive:
    for name, data in list(uploaded.items())[:MAX_FILES]:
        entry = {'name': os.path.basename(name)[:180], 'sha256': sha256(data)}
        try:
            if not name.lower().endswith(SUPPORTED):
                raise ValueError('Format d’image non pris en charge.')
            image = ImageOps.exif_transpose(Image.open(io.BytesIO(data)))
            entry['originalSize'] = list(image.size)
${transform.body}
            stem = os.path.splitext(os.path.basename(name))[0][:120] or 'image'
            out_name, counter = stem + '${extension}', 1
            while out_name in used_names:
                counter += 1
                out_name = f'{stem}-{counter}${extension}'
            used_names.add(out_name)
            buffer = io.BytesIO()
            result_image.save(buffer, ${saveArgs})
            archive.writestr(out_name, buffer.getvalue())
            entry.update({'output': out_name, 'outputSize': list(result_image.size), 'outputSha256': sha256(buffer.getvalue())})
        except UnidentifiedImageError:
            entry['error'] = 'Fichier image illisible.'
        except Exception as exc:
            entry['error'] = str(exc)[:300]
        manifest.append(entry)
    archive.writestr('manifest.json', json.dumps({'taskId': TASK_ID, 'episodeId': TASK['episode']['id'], 'files': manifest}, ensure_ascii=False, indent=2))

valid = [item for item in manifest if 'error' not in item]
files.download(archive_name)
finish(
    [{'kind': 'archive', 'name': archive_name, 'summary': f'{len(valid)} image(s) ${summary}, {len(manifest) - len(valid)} refusée(s). Archive locale avec manifest; aucune image renvoyée à CARTHAGO.'}],
    ['Python standard library', 'Pillow (préinstallé dans Colab)'],
    status='completed' if valid else 'failed',
    error='' if valid else 'Aucune image valide.',
)
`;

const BATCH_IMAGES = imageLoop({
  archivePrefix: "carthago-images-batch",
  settings: "MAX_SIDE = 2048  # côté le plus long après redimensionnement\nJPEG_QUALITY = 90\n",
  body: `            result_image = image.copy()
            result_image.thumbnail((MAX_SIDE, MAX_SIDE))
            if result_image.mode not in ('RGB', 'L'):
                result_image = result_image.convert('RGB')`,
}, "redimensionnée(s) en JPEG sans métadonnées", ".jpg", "'JPEG', quality=JPEG_QUALITY, optimize=True");

const ENHANCEMENT = imageLoop({
  archivePrefix: "carthago-images-enhanced",
  settings: "AUTOCONTRAST_CUTOFF = 1  # % de pixels écrêtés de chaque côté\nSHARPNESS = 1.3\nCONTRAST = 1.05\n",
  body: `            base = image.convert('RGB')
            entry['meanLuminanceBefore'] = round(ImageStat.Stat(base.convert('L')).mean[0], 2)
            result_image = ImageOps.autocontrast(base, cutoff=AUTOCONTRAST_CUTOFF)
            result_image = ImageEnhance.Contrast(result_image).enhance(CONTRAST)
            result_image = ImageEnhance.Sharpness(result_image).enhance(SHARPNESS)
            entry['meanLuminanceAfter'] = round(ImageStat.Stat(result_image.convert('L')).mean[0], 2)`,
}, "améliorée(s) par retouche classique (contraste, netteté; sans IA)", ".png", "'PNG', optimize=True");

const VIDEO = `
import shutil, subprocess, tempfile, glob

INTERVAL_SECONDS = 2.0  # une image toutes les N secondes
MAX_FRAMES_PER_VIDEO = 300
MAX_FILES = 5
SUPPORTED = ('.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v')
if not shutil.which('ffmpeg') or not shutil.which('ffprobe'):
    raise RuntimeError('ffmpeg/ffprobe introuvable dans ce runtime; rien n’est installé automatiquement.')

print('2/2 — Sélectionne une à cinq vidéos. Les images extraites restent dans ton navigateur.')
uploaded = files.upload()
workdir = tempfile.mkdtemp(prefix='carthago-frames-')
manifest = []
archive_name = 'carthago-video-frames-' + SAFE_TASK_ID + '.zip'
with zipfile.ZipFile(archive_name, 'w', zipfile.ZIP_DEFLATED) as archive:
    for index, (name, data) in enumerate(list(uploaded.items())[:MAX_FILES], start=1):
        entry = {'name': os.path.basename(name)[:180], 'sha256': sha256(data)}
        try:
            extension = os.path.splitext(name)[1].lower()
            if extension not in SUPPORTED:
                raise ValueError('Format vidéo non pris en charge.')
            source_path = os.path.join(workdir, f'input-{index}{extension}')
            with open(source_path, 'wb') as handle:
                handle.write(data)
            probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', source_path], capture_output=True, text=True, timeout=120, check=True)
            duration = float(json.loads(probe.stdout).get('format', {}).get('duration') or 0)
            frames_dir = os.path.join(workdir, f'frames-{index}')
            os.makedirs(frames_dir)
            subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', source_path, '-vf', f'fps=1/{INTERVAL_SECONDS}', '-frames:v', str(MAX_FRAMES_PER_VIDEO), '-q:v', '3', os.path.join(frames_dir, 'frame-%05d.jpg')], check=True, timeout=1800)
            frames = sorted(glob.glob(os.path.join(frames_dir, '*.jpg')))
            prefix = f'video-{index:02d}'
            for position, frame_path in enumerate(frames):
                archive.write(frame_path, f'{prefix}/{os.path.basename(frame_path)}')
            entry.update({'durationSeconds': round(duration, 3), 'intervalSeconds': INTERVAL_SECONDS, 'frames': len(frames), 'folder': prefix})
        except Exception as exc:
            entry['error'] = str(exc)[:300]
        manifest.append(entry)
    archive.writestr('manifest.json', json.dumps({'taskId': TASK_ID, 'episodeId': TASK['episode']['id'], 'videos': manifest}, ensure_ascii=False, indent=2))

valid = [item for item in manifest if 'error' not in item]
total_frames = sum(item.get('frames', 0) for item in valid)
files.download(archive_name)
finish(
    [{'kind': 'archive', 'name': archive_name, 'summary': f'{total_frames} image(s) extraite(s) de {len(valid)} vidéo(s), une toutes les {INTERVAL_SECONDS:g} s; {len(manifest) - len(valid)} refusée(s).'}],
    ['Python standard library', 'ffmpeg (préinstallé dans Colab)'],
    status='completed' if valid else 'failed',
    error='' if valid else 'Aucune vidéo valide.',
)
`;

const COMPARISON = `
import statistics

MAX_FILES = 100
print('2/2 — Sélectionne les résultats Colab CARTHAGO (JSON) à comparer.')
uploaded = files.upload()
rows, refused = [], []
for name, data in list(uploaded.items())[:MAX_FILES]:
    try:
        result = json.loads(data.decode('utf-8'))
        if result.get('format') != 'carthago-one-colab-result' or result.get('schemaVersion') != 1:
            raise ValueError('format non pris en charge')
        source, runtime = result.get('source', {}), result.get('runtime', {})
        if runtime.get('accelerator') not in ('cpu', 'unknown'):
            raise ValueError('résultat non CPU refusé')
        rows.append({
            'file': os.path.basename(name)[:180],
            'resultId': str(result.get('resultId', ''))[:220],
            'notebookId': str(source.get('notebookId', ''))[:100],
            'notebookVersion': str(source.get('notebookVersion', ''))[:40],
            'episodeId': str(source.get('episodeId', ''))[:200],
            'sameEpisode': source.get('episodeId') == TASK['episode']['id'],
            'status': str(runtime.get('status', ''))[:30],
            'model': str(runtime.get('model', 'none'))[:160],
            'elapsedSeconds': runtime.get('elapsedSeconds') if isinstance(runtime.get('elapsedSeconds'), (int, float)) else None,
            'outputs': len(result.get('outputs') or []),
        })
    except Exception as exc:
        refused.append({'file': os.path.basename(name)[:180], 'error': str(exc)[:300]})

summary = {}
for row in rows:
    group = summary.setdefault(row['notebookId'], {'runs': 0, 'completed': 0, 'failed': 0, 'elapsed': []})
    group['runs'] += 1
    group['completed'] += row['status'] == 'completed'
    group['failed'] += row['status'] == 'failed'
    if row['elapsedSeconds'] is not None:
        group['elapsed'].append(row['elapsedSeconds'])
for group in summary.values():
    elapsed = group.pop('elapsed')
    group['medianElapsedSeconds'] = round(statistics.median(elapsed), 2) if elapsed else None

archive_name = 'carthago-results-comparison-' + SAFE_TASK_ID + '.zip'
header = ['file', 'resultId', 'notebookId', 'notebookVersion', 'episodeId', 'sameEpisode', 'status', 'model', 'elapsedSeconds', 'outputs']
csv_rows = [','.join(header)] + [','.join('"' + str(row[key]).replace('"', '""') + '"' for key in header) for row in rows]
with zipfile.ZipFile(archive_name, 'w', zipfile.ZIP_DEFLATED) as archive:
    archive.writestr('comparison.json', json.dumps({'episodeId': TASK['episode']['id'], 'byNotebook': summary, 'results': rows, 'refused': refused}, ensure_ascii=False, indent=2))
    archive.writestr('comparison.csv', '\\n'.join(csv_rows) + '\\n')
files.download(archive_name)
other = sum(1 for row in rows if not row['sameEpisode'])
finish(
    [{'kind': 'report', 'name': archive_name, 'summary': f'{len(rows)} résultat(s) comparé(s) sur {len(summary)} notebook(s), {other} d’un autre épisode, {len(refused)} refusé(s). Aucun modèle exécuté.'}],
    ['Python standard library'],
    status='completed' if rows else 'failed',
    error='' if rows else 'Aucun résultat CARTHAGO valide à comparer.',
)
`;

export const COLAB_CPU_WORKFLOWS = {
  "audio-analysis": { code: AUDIO, title: "analyse audio WAV", accepts: "WAV PCM 16 bits" },
  "animatic-preparation": { code: ANIMATIC, title: "préparation d’animatique", accepts: "paquet storyboard Phase 4" },
  "batch-image-processing": { code: BATCH_IMAGES, title: "traitement d’images par lots", accepts: "JPG, PNG, WebP, TIFF, BMP" },
  "image-enhancement": { code: ENHANCEMENT, title: "amélioration d’images classique", accepts: "JPG, PNG, WebP, TIFF, BMP" },
  "video-frames": { code: VIDEO, title: "extraction d’images vidéo", accepts: "MP4, MOV, MKV, WebM, AVI" },
  "model-evaluation": { code: COMPARISON, title: "comparaison de résultats Colab", accepts: "résultats JSON CARTHAGO" },
};

export function cpuWorkflowCells(notebookId, version) {
  const workflow = COLAB_CPU_WORKFLOWS[notebookId];
  if (!workflow) throw new Error("Notebook indisponible au téléchargement.");
  return [
    { cell_type: "markdown", metadata: {}, source: lines(`
# CARTHAGO ONE — ${workflow.title}

Notebook CPU-only : il n’installe rien, ne demande ni GPU ni TPU, n’exécute aucun modèle et n’utilise ni Drive ni OAuth.

1. Exécute la cellule 1 et choisis le paquet de tâche JSON exporté depuis CARTHAGO ONE.
2. Exécute la cellule 2 et choisis les fichiers à traiter (${workflow.accepts}).
3. Garde l’archive produite et importe le résultat JSON dans CARTHAGO ONE > Colab AI Compute Lab.
`) },
    { cell_type: "code", execution_count: null, metadata: {}, outputs: [], source: colabTaskPrelude(notebookId, version) },
    { cell_type: "code", execution_count: null, metadata: {}, outputs: [], source: lines(workflow.code) },
  ];
}
