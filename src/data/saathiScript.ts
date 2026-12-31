import { WakePreset } from "../types";

export const ORIGINAL_SAATHI_PYTHON = `"""Saathi: Hindi + English voice assistant for Windows.

Install:  pip install google-genai SpeechRecognition pyaudio edge-tts pygame-ce pyautogui pillow
Key:      setx GEMINI_API_KEY "aapki_key"   (phir nayi terminal kholein)
Run:      python saathi.py          (voice)
          python saathi.py --text   (type karke)
"""
import asyncio, datetime, json, os, re, subprocess, sys, tempfile, webbrowser
from pathlib import Path
from urllib.parse import quote_plus

from google import genai
from google.genai import types

NAME = "Saathi"
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
VOICE = "hi-IN-SwaraNeural"
MEMORY = Path.home() / "saathi_memory.json"
APPS = {"notepad": "notepad", "calculator": "calc", "paint": "mspaint",
        "explorer": "explorer", "chrome": "start chrome", "settings": "start ms-settings:"}
WAKE = re.compile(r"(?<!\\S)(saathi|sathi|saathee|साथी|साथि)(?!\\S)[\\s,.!?]*", re.IGNORECASE)


def load_memory() -> list:
    try:
        return json.loads(MEMORY.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []


def wait_for_command() -> str:
    """Wake word sunne tak rukta hai, phir command return karta hai."""
    if "--text" in sys.argv:
        return listen()
    while True:
        heard = listen()
        match = WAKE.search(heard)
        if not match:
            continue
        command = heard[match.end():].strip()
        if not command:
            speak("Ji, boliye.")
            command = listen()
        if command:
            return command


# ---------- Tools: naya kaam sikhana ho to yahan function jodein ----------
def open_app(name: str) -> str:
    """Open a Windows app: notepad, calculator, paint, explorer, chrome or settings."""
    command = APPS.get(name.lower())
    if not command:
        return f"{name} allowed list mein nahi hai"
    subprocess.Popen(command, shell=True)
    return f"{name} khul gaya"


def google_search(query: str) -> str:
    """Search Google in the browser."""
    webbrowser.open("https://www.google.com/search?q=" + quote_plus(query))
    return "Search khol diya"


def play_youtube(query: str) -> str:
    """Show YouTube results for a song or video."""
    webbrowser.open("https://www.youtube.com/results?search_query=" + quote_plus(query))
    return "YouTube results khol diye"


def get_time() -> str:
    """Get the current date and time."""
    return datetime.datetime.now().strftime("%A, %d %B %Y, %I:%M %p")


def type_text(text: str) -> str:
    """Type English text into the active window after 3 seconds."""
    import pyautogui
    pyautogui.sleep(3)
    pyautogui.write(text, interval=0.02)
    return "Type kar diya"


def take_screenshot() -> str:
    """Save a screenshot in the home folder."""
    import pyautogui
    path = Path.home() / f"screenshot_{datetime.datetime.now():%Y%m%d_%H%M%S}.png"
    pyautogui.screenshot(str(path))
    return f"Screenshot saved: {path}"


def remember(fact: str) -> str:
    """Remember a fact about the user for future sessions."""
    MEMORY.write_text(json.dumps(load_memory() + [fact], ensure_ascii=False), encoding="utf-8")
    return "Yaad rakh liya"


# ---------- Awaaz ----------
def speak(text: str):
    print(f"{NAME}: {text}")
    if "--text" in sys.argv:
        return
    try:
        import edge_tts, pygame
        path = os.path.join(tempfile.gettempdir(), "saathi.mp3")
        asyncio.run(edge_tts.Communicate(text, VOICE).save(path))
        pygame.mixer.init()
        pygame.mixer.music.load(path)
        pygame.mixer.music.play()
        while pygame.mixer.music.get_busy():
            pygame.time.wait(100)
        pygame.mixer.quit()
    except Exception as error:
        print("(Awaaz nahi chali:", error, ")")


def listen() -> str:
    if "--text" in sys.argv:
        return input("Aap: ").strip()
    import speech_recognition as sr
    recognizer = sr.Recognizer()
    with sr.Microphone() as mic:
        recognizer.adjust_for_ambient_noise(mic, duration=0.5)
        print("Sun raha hoon...")
        try:
            audio = recognizer.listen(mic, timeout=8, phrase_time_limit=15)
            text = recognizer.recognize_google(audio, language="hi-IN")
        except (sr.WaitTimeoutError, sr.UnknownValueError):
            return ""
        except sr.RequestError as error:
            print("Speech service error:", error)
            return ""
    print("Aap:", text)
    return text


def main():
    client = genai.Client()
    prompt = (f"You are {NAME}, a helpful desktop assistant. Reply briefly in the user's "
              "language (Hindi or English), without markdown. Use tools to do tasks. "
              f"Known facts about the user: {load_memory()}")
    chat = client.chats.create(model=MODEL, config=types.GenerateContentConfig(
        system_instruction=prompt,
        tools=[open_app, google_search, play_youtube, get_time,
               type_text, take_screenshot, remember]))
    speak("Namaste! Main Saathi hoon. Jab zaroorat ho, Hey Saathi boliye.")
    while True:
        said = wait_for_command()
        if not said:
            continue
        if said.lower() in ("exit", "quit", "bye", "band karo", "बंद करो", "बाय"):
            speak("Theek hai, phir milenge.")
            break
        try:
            speak(chat.send_message(said).text or "Ho gaya.")
        except Exception as error:
            print("Error:", error)


if __name__ == "__main__":
    main()
`;

export const ORIGINAL_SAATHI_APP_PYTHON = `"""Saathi ka window app. Ise saathi.py ke saath usi folder mein rakhein."""
import queue, threading, tkinter as tk
from tkinter.scrolledtext import ScrolledText

import saathi

messages = queue.Queue()
saathi.print = lambda *parts: messages.put(" ".join(map(str, parts)))


def run_assistant():
    try:
        saathi.main()
    except Exception as error:
        messages.put(f"Error: {error}")


def start():
    button.config(state="disabled", text="Chalu hai: 'Hey Saathi' boliye")
    threading.Thread(target=run_assistant, daemon=True).start()


def refresh():
    while not messages.empty():
        log.insert("end", messages.get() + "\\n")
        log.see("end")
    window.after(200, refresh)


window = tk.Tk()
window.title("Saathi")
window.geometry("480x560")
window.configure(bg="#101827")

tk.Label(window, text="Saathi", font=("Segoe UI", 24, "bold"),
         bg="#101827", fg="white").pack(pady=10)
log = ScrolledText(window, wrap="word", font=("Segoe UI", 11),
                   bg="#1f2937", fg="white", borderwidth=0)
log.pack(fill="both", expand=True, padx=12)
button = tk.Button(window, text="Start", font=("Segoe UI", 13, "bold"),
                   bg="#2563eb", fg="white", command=start)
button.pack(fill="x", padx=12, pady=12)

refresh()
window.mainloop()
`;

export const ORIGINAL_SUNA_KOTLIN = `package com.example.suna

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.AlarmClock
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.widget.Button
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : Activity(), RecognitionListener {
    private lateinit var screen: TextView
    private lateinit var ringView: SonaAudioRingView
    private lateinit var micButton: Button
    private lateinit var stopAllButton: Button
    private lateinit var tts: TextToSpeech
    private var recognizer: SpeechRecognizer? = null
    private val handler = Handler(Looper.getMainLooper())
    private var active = false
    private var isWakeListening = false
    private var inConversationMode = false
    private val wake = Regex("(?:^|\\\\s)(suna|sona|soona|सोना|सुना)(?=$|[\\\\s,.!?])[\\\\s,.!?]*", RegexOption.IGNORE_CASE)

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        setContentView(R.layout.activity_main)

        screen = findViewById(R.id.statusText)
        ringView = findViewById(R.id.sonaRingView)
        micButton = findViewById(R.id.micButton)
        stopAllButton = findViewById(R.id.stopAllButton)

        screen.text = "Boliye: Sona torch on karo"
        micButton.setOnClickListener {
            if (isWakeListening || inConversationMode) {
                stopSona()
                screen.text = "Mic paused"
                micButton.text = "Start Voice"
            } else {
                active = true
                startSonaWakeWord()
                screen.text = "Sona sunne ke liye tayyar hai..."
                micButton.text = "Stop Voice"
            }
        }
        stopAllButton.setOnClickListener { turnEverythingOff() }

        tts = TextToSpeech(this) { tts.language = Locale("hi", "IN") }
        tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) {
                runOnUiThread { ringView.setSpeaking(true) }
            }
            override fun onDone(id: String?) {
                runOnUiThread {
                    ringView.setSpeaking(false)
                    listenSoon()
                }
            }
            @Deprecated("Deprecated in Java")
            override fun onError(id: String?) {
                runOnUiThread {
                    ringView.setSpeaking(false)
                    listenSoon()
                }
            }
        })
        requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO,
            Manifest.permission.READ_CONTACTS), 1)
    }

    override fun onResume() {
        super.onResume()
        active = true
        if (!inConversationMode) {
            startSonaWakeWord()
        } else {
            listenSoon()
        }
    }

    override fun onPause() {
        super.onPause()
        active = false
        stopSona()
        handler.removeCallbacksAndMessages(null)
        recognizer?.destroy()
        recognizer = null
    }

    override fun onDestroy() {
        tts.shutdown()
        super.onDestroy()
    }

    private fun startSonaWakeWord() {
        isWakeListening = true
        inConversationMode = false
        listenForSona()
    }

    private fun listenForSona() {
        if (!active || !isWakeListening || tts.isSpeaking ||
            checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return
        recognizer?.destroy()
        recognizer = SpeechRecognizer.createSpeechRecognizer(this)
        recognizer?.setRecognitionListener(this)
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "hi-IN")
        }
        try {
            recognizer?.startListening(intent)
        } catch (_: Exception) {
            isWakeListening = false
        }
    }

    private fun checkSonaWakeWord(text: String): Boolean {
        if (text.contains("सोना") || text.contains("sona", ignoreCase = true)) {
            isWakeListening = false
            speak("जी बाबू ❤️ बोलिए, मैं सुन रही हूँ।")
            startConversationMode()
            return true
        }
        return false
    }

    private fun startConversationMode() {
        inConversationMode = true
        isWakeListening = false
    }

    private fun stopSona() {
        isWakeListening = false
        inConversationMode = false
        ringView.setSpeaking(false)
        ringView.setListening(false)
        recognizer?.stopListening()
        recognizer?.cancel()
        tts.stop()
    }

    private fun listenSoon() {
        handler.removeCallbacksAndMessages(null)
        handler.postDelayed({
            if (isWakeListening) listenForSona() else listen()
        }, 600)
    }

    private fun listen() {
        if (!active || tts.isSpeaking ||
            checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return
        recognizer?.destroy()
        recognizer = SpeechRecognizer.createSpeechRecognizer(this)
        recognizer?.setRecognitionListener(this)
        recognizer?.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "hi-IN"))
    }

    private fun speak(text: String) {
        screen.text = text
        ringView.setListening(false)
        ringView.setSpeaking(true)
        recognizer?.cancel()
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "suna")
    }

    override fun onResults(results: Bundle) {
        val heard = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            ?.firstOrNull()?.lowercase() ?: ""
        screen.text = heard
        if (heard.trim() in listOf(
                "phone sab band karo",
                "फोन सब बंद करो",
                "फोन की सारी चीजें बंद करो",
                "सोना सब बंद कर दो"
            )
        ) {
            turnEverythingOff()
            return
        }
        if (inConversationMode) {
            inConversationMode = false
            try {
                run(heard.trim())
            } catch (e: Exception) {
                speak("Yeh kaam nahi ho paaya")
            }
            return
        }
        val match = wake.find(heard)
        if (match == null) { listenSoon(); return }
        val command = heard.substring(match.range.last + 1).trim()
        if (command.isEmpty() && checkSonaWakeWord(heard)) {
            return
        }
        try {
            run(command)
        } catch (e: Exception) {
            speak("Yeh kaam nahi ho paaya")
        }
    }

    private fun run(cmd: String) {
        val audio = getSystemService(AUDIO_SERVICE) as AudioManager
        when {
            cmd.isEmpty() -> speak("Ji, Sona ke saath command boliye")
            cmd in listOf(
                "phone sab band karo",
                "फोन सब बंद करो",
                "फोन की सारी चीजें बंद करो",
                "सोना सब बंद कर दो",
                "सब बंद कर दो"
            ) || "everything off" in cmd || "sab band" in cmd || "sab kuch band" in cmd || "stop everything" in cmd -> turnEverythingOff()
            "torch" in cmd -> torch("off" !in cmd && "band" !in cmd)
            "time" in cmd -> speak(SimpleDateFormat("h:mm a", Locale.US).format(Date()))
            "volume" in cmd -> {
                val down = "kam" in cmd || "down" in cmd
                audio.adjustVolume(if (down) AudioManager.ADJUST_LOWER else AudioManager.ADJUST_RAISE,
                    AudioManager.FLAG_SHOW_UI)
                speak("Ho gaya")
            }
            "alarm" in cmd -> {
                startActivity(Intent(AlarmClock.ACTION_SHOW_ALARMS))
                speak("Alarm khol diya")
            }
            cmd.startsWith("call ") -> call(cmd.removePrefix("call ").trim())
            cmd.startsWith("youtube ") -> {
                val query = Uri.encode(cmd.removePrefix("youtube ").trim())
                startActivity(Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://www.youtube.com/results?search_query=$query")))
                speak("YouTube khol diya")
            }
            cmd.startsWith("open ") || cmd.endsWith(" kholo") ->
                openApp(cmd.removePrefix("open ").removeSuffix(" kholo").trim())
            else -> {
                startActivity(Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://www.google.com/search?q=" + Uri.encode(cmd))))
                speak("Google par dhoondh raha hoon")
            }
        }
    }

    private fun torch(on: Boolean) {
        val camera = getSystemService(CAMERA_SERVICE) as CameraManager
        val id = camera.cameraIdList.first {
            camera.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
        }
        camera.setTorchMode(id, on)
        speak(if (on) "Torch chalu" else "Torch band")
    }

    private fun turnEverythingOff() {
        // Stop microphone and Sona wake word
        active = false
        stopSona()
        handler.removeCallbacksAndMessages(null)
        recognizer?.destroy()
        recognizer = null

        // Mute media volume
        val audio = getSystemService(AUDIO_SERVICE) as AudioManager
        audio.adjustStreamVolume(
            AudioManager.STREAM_MUSIC,
            AudioManager.ADJUST_MUTE,
            0
        )

        // Turn flashlight off
        try {
            val camera = getSystemService(CAMERA_SERVICE) as CameraManager
            val id = camera.cameraIdList.firstOrNull {
                camera.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            }
            if (id != null) camera.setTorchMode(id, false)
        } catch (_: Exception) {}

        screen.text = "Everything stopped"
        micButton.text = "Start Voice"
    }

    private fun openApp(name: String) {
        val apps = packageManager.queryIntentActivities(
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
        val app = apps.firstOrNull { it.loadLabel(packageManager).toString().lowercase() == name }
            ?: apps.firstOrNull { name in it.loadLabel(packageManager).toString().lowercase() }
        val intent = app?.let { packageManager.getLaunchIntentForPackage(it.activityInfo.packageName) }
        if (name.isEmpty() || intent == null) speak("App nahi mila")
        else { startActivity(intent); speak("Khol diya") }
    }

    private fun call(name: String) {
        var number: String? = if (name.any { it.isDigit() }) name else null
        if (number == null && name.isNotEmpty() &&
            checkSelfPermission(Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED) {
            contentResolver.query(Phone.CONTENT_URI, arrayOf(Phone.NUMBER),
                "\${Phone.DISPLAY_NAME} LIKE ?", arrayOf("%$name%"), null)?.use {
                if (it.moveToFirst()) number = it.getString(0)
            }
        }
        if (number == null) { speak("Contact nahi mila"); return }
        startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(number))))
        speak("Number laga diya, call button dabaiye")
    }

    override fun onError(error: Int) {
        ringView.setListening(false)
        listenSoon()
    }
    override fun onReadyForSpeech(params: Bundle?) {
        ringView.setListening(true)
    }
    override fun onBeginningOfSpeech() {
        ringView.setListening(true)
    }
    override fun onRmsChanged(rms: Float) {
        ringView.updateAmplitude(rms)
    }
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {
        ringView.setListening(false)
    }
    override fun onPartialResults(results: Bundle?) {}
    override fun onEvent(type: Int, params: Bundle?) {}
}
`;

export const SUNA_AUDIO_RING_VIEW_KT = `package com.example.suna

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.AttributeSet
import android.view.View
import android.view.animation.LinearInterpolator
import kotlin.math.min
import kotlin.math.sin

class SonaAudioRingView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : View(context, attrs, defStyleAttr) {

    private var isSpeaking = false
    private var isListening = false
    private var amplitude = 0f
    private var pulsePhase = 0f

    private val corePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = Color.parseColor("#18181B")
    }

    private val innerRingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 6f
        color = Color.parseColor("#1D4ED8")
        alpha = 90
    }

    private val outerRingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = 4f
        color = Color.parseColor("#1D4ED8")
        alpha = 50
    }

    private val animator = ValueAnimator.ofFloat(0f, (Math.PI * 2).toFloat()).apply {
        duration = 1600L
        repeatCount = ValueAnimator.INFINITE
        interpolator = LinearInterpolator()
        addUpdateListener {
            pulsePhase = it.animatedValue as Float
            invalidate()
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        animator.start()
    }

    override fun onDetachedFromWindow() {
        animator.cancel()
        super.onDetachedFromWindow()
    }

    fun setSpeaking(speaking: Boolean) {
        isSpeaking = speaking
        if (!speaking) amplitude = 0f
        updateColors()
        invalidate()
    }

    fun setListening(listening: Boolean) {
        isListening = listening
        if (!listening && !isSpeaking) amplitude = 0f
        updateColors()
        invalidate()
    }

    fun updateAmplitude(rmsDb: Float) {
        // Normalize Android SpeechRecognizer RMS (-2..10 dB) into 0..1
        val normalized = ((rmsDb + 2f) / 12f).coerceIn(0f, 1f)
        amplitude = amplitude * 0.65f + normalized * 0.35f
        invalidate()
    }

    private fun updateColors() {
        when {
            isSpeaking -> {
                corePaint.color = Color.parseColor("#1D4ED8")
                innerRingPaint.color = Color.parseColor("#1D4ED8")
                outerRingPaint.color = Color.parseColor("#3B82F6")
            }
            isListening -> {
                corePaint.color = Color.parseColor("#15803D")
                innerRingPaint.color = Color.parseColor("#15803D")
                outerRingPaint.color = Color.parseColor("#22C55E")
            }
            else -> {
                corePaint.color = Color.parseColor("#18181B")
                innerRingPaint.color = Color.parseColor("#71717A")
                outerRingPaint.color = Color.parseColor("#A1A1AA")
            }
        }
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val cx = width / 2f
        val cy = height / 2f
        val maxRadius = min(cx, cy) - 12f
        if (maxRadius <= 0f) return

        val wave = ((sin(pulsePhase.toDouble()).toFloat() + 1f) / 2f)
        val energy = when {
            isSpeaking -> 0.45f + wave * 0.45f
            isListening -> 0.2f + amplitude * 0.7f
            else -> wave * 0.14f
        }

        val coreRadius = maxRadius * 0.44f
        val innerRadius = coreRadius + (maxRadius - coreRadius) * (0.38f + energy * 0.28f)
        val outerRadius = coreRadius + (maxRadius - coreRadius) * (0.62f + energy * 0.38f)

        innerRingPaint.alpha = if (isSpeaking || isListening) (110 + (energy * 90)).toInt().coerceAtMost(220) else 65
        outerRingPaint.alpha = if (isSpeaking || isListening) (70 + (energy * 80)).toInt().coerceAtMost(180) else 35

        canvas.drawCircle(cx, cy, outerRadius, outerRingPaint)
        canvas.drawCircle(cx, cy, innerRadius, innerRingPaint)
        canvas.drawCircle(cx, cy, coreRadius + energy * 6f, corePaint)
    }
}
`;

export const SUNA_ACTIVITY_MAIN_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#F7F7F5"
    android:gravity="center"
    android:orientation="vertical"
    android:padding="24dp">

    <TextView
        android:id="@+id/titleText"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="Sona"
        android:textColor="#18181B"
        android:textSize="32sp"
        android:textStyle="bold" />

    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="Hindi + English Voice Assistant"
        android:textColor="#71717A"
        android:textSize="14sp" />

    <com.example.suna.SonaAudioRingView
        android:id="@+id/sonaRingView"
        android:layout_width="220dp"
        android:layout_height="220dp"
        android:layout_marginTop="36dp"
        android:layout_marginBottom="28dp" />

    <TextView
        android:id="@+id/statusText"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center"
        android:minLines="2"
        android:paddingHorizontal="12dp"
        android:text="Boliye: Sona torch on karo"
        android:textColor="#18181B"
        android:textSize="18sp" />

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="36dp"
        android:gravity="center"
        android:orientation="horizontal">

        <Button
            android:id="@+id/micButton"
            android:layout_width="0dp"
            android:layout_height="52dp"
            android:layout_marginEnd="8dp"
            android:layout_weight="1"
            android:backgroundTint="#18181B"
            android:text="Stop Voice"
            android:textAllCaps="false"
            android:textColor="#FFFFFF"
            android:textSize="15sp" />

        <Button
            android:id="@+id/stopAllButton"
            android:layout_width="0dp"
            android:layout_height="52dp"
            android:layout_marginStart="8dp"
            android:layout_weight="1"
            android:backgroundTint="#B91C1C"
            android:text="Stop All"
            android:textAllCaps="false"
            android:textColor="#FFFFFF"
            android:textSize="15sp" />
    </LinearLayout>

</LinearLayout>
`;

export const SUNA_ANDROID_MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="com.android.alarm.permission.SET_ALARM" />

    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
    </queries>

    <application
        android:label="Suna"
        android:theme="@android:style/Theme.Material.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

export const SUNA_GITHUB_WORKFLOW = `name: Build APK
on: workflow_dispatch

jobs:
  apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17
      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.10.2
      - run: unzip -o suna.zip
      - run: gradle assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: Suna-APK
          path: app/build/outputs/apk/debug/app-debug.apk
`;

export interface CommandItem {
  id: string;
  toolName: string;
  platform: "Windows + Web" | "Android + Web" | "All Platforms";
  title: string;
  description: string;
  hindiPrompt: string;
  englishPrompt: string;
}

export const COMMAND_CATALOG: CommandItem[] = [
  {
    id: "torch",
    toolName: "set_torch",
    platform: "Android + Web",
    title: "Flashlight / Torch",
    description: "Toggles your device camera torch when supported, or opens a full-screen bright flashlight overlay.",
    hindiPrompt: "Sona torch on karo",
    englishPrompt: "Sona turn off the torch",
  },
  {
    id: "volume",
    toolName: "adjust_volume",
    platform: "Android + Web",
    title: "Voice Volume Control",
    description: "Raises, lowers, or sets the exact spoken assistant output volume right inside the app.",
    hindiPrompt: "Sona volume kam karo",
    englishPrompt: "Sona increase volume",
  },
  {
    id: "alarm",
    toolName: "manage_alarms",
    platform: "Android + Web",
    title: "Alarms & Reminders",
    description: "Opens the built-in Alarms panel or schedules a real live alarm with an audible chime.",
    hindiPrompt: "Sona subah 7 baje ka alarm laga do",
    englishPrompt: "Sona set an alarm for 08:30 AM",
  },
  {
    id: "call",
    toolName: "call_contact",
    platform: "Android + Web",
    title: "Quick Dial & Contacts",
    description: "Matches a saved contact or phone number and gives you a one-tap dial link.",
    hindiPrompt: "Sona Mummy ko call karo",
    englishPrompt: "Sona call 9876543210",
  },
  {
    id: "open-calc",
    toolName: "open_app",
    platform: "All Platforms",
    title: "Open Apps",
    description: "Launches notepad, calculator, paint, phone, explorer, settings, or chrome link directly.",
    hindiPrompt: "Saathi calculator khol do",
    englishPrompt: "Saathi open notepad",
  },
  {
    id: "google-search",
    toolName: "google_search",
    platform: "All Platforms",
    title: "Google Search",
    description: "Generates a clean direct Google Search link ready to open in a new browser tab.",
    hindiPrompt: "Saathi Google par Jaipur ka mausam search karo",
    englishPrompt: "Saathi search Google for best Hindi podcasts",
  },
  {
    id: "play-youtube",
    toolName: "play_youtube",
    platform: "All Platforms",
    title: "YouTube Lookup",
    description: "Finds songs, bhajans, videos, or tutorials on YouTube with a clickable launch card.",
    hindiPrompt: "Saathi YouTube par Kishore Kumar ke gaane chalao",
    englishPrompt: "Saathi play lofi study music on YouTube",
  },
  {
    id: "get-time",
    toolName: "get_time",
    platform: "All Platforms",
    title: "Current Date & Time",
    description: "Reads your real local weekday, date, and clock time accurately in Hindi or English.",
    hindiPrompt: "Saathi abhi kitne baje hain?",
    englishPrompt: "Saathi what is the date and time right now?",
  },
  {
    id: "type-text",
    toolName: "type_text",
    platform: "Windows + Web",
    title: "Auto-Type Dictation",
    description: "Opens Notepad and types the dictated message character-by-character after a 3s countdown.",
    hindiPrompt: "Saathi Notepad mein type karo Namaste India, kaise ho?",
    englishPrompt: "Saathi type meeting starts at 4 PM sharp",
  },
  {
    id: "take-screenshot",
    toolName: "take_screenshot",
    platform: "Windows + Web",
    title: "Workspace Snapshot",
    description: "Renders a clean PNG snapshot card of the current assistant state and stores it in Explorer.",
    hindiPrompt: "Saathi screenshot le lo",
    englishPrompt: "Saathi take a screenshot",
  },
  {
    id: "remember",
    toolName: "remember",
    platform: "Windows + Web",
    title: "Persistent Memory",
    description: "Saves facts, preferences, and reminders into saathi_memory.json for future conversations.",
    hindiPrompt: "Saathi yaad rakhna mujhe adrak wali chai pasand hai",
    englishPrompt: "Saathi remember that my favorite color is cobalt blue",
  },
];

export function getWakeRegex(preset: WakePreset): RegExp {
  if (preset === "saathi") {
    return /(?:^|\s)(saathi|sathi|saathee|साथी|साथि)(?=$|[\s,.!?])[\s,.!?]*/i;
  }
  if (preset === "suna") {
    return /(?:^|\s)(suna|sona|soona|सोना|सुना)(?=$|[\s,.!?])[\s,.!?]*/i;
  }
  return /(?:^|\s)(saathi|sathi|saathee|साथी|साथि|suna|sona|soona|सोना|सुना)(?=$|[\s,.!?])[\s,.!?]*/i;
}

export const EXIT_COMMANDS = new Set([
  "exit",
  "quit",
  "bye",
  "band karo",
  "बंद करो",
  "बाय",
  "stop listening",
]);

export const STOP_ALL_COMMANDS = new Set([
  "turn everything off",
  "everything off",
  "stop everything",
  "stop all",
  "sab band karo",
  "sab kuch band karo",
  "phone sab band karo",
  "फोन सब बंद करो",
  "फोन की सारी चीजें बंद करो",
  "सोना सब बंद कर दो",
  "सब बंद कर दो",
  "सब बंद करो",
  "सब कुछ बंद करो",
]);
