import { useState, useEffect, useCallback, useRef } from 'react'
// eslint-disable-next-line no-restricted-syntax
import { View, Text, Input as TaroNativeInput } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Star, Timer, Trophy, Play, Upload, ClipboardPaste } from 'lucide-react-taro'
import { Network } from '@/network'
import { getAllWords } from '@/data/word-bank'
import { useUserStore } from '@/stores/user'

// 合并所有级别词汇为一个词库
const ALL_WORDS = getAllWords()

// 标准键盘手指分工映射
const fingerColorMap = {
  'left-pinky': '#FF6B6B',
  'left-ring': '#FFA500',
  'left-middle': '#FFD700',
  'left-index': '#32CD32',
  'right-index': '#00CED1',
  'right-middle': '#4169E1',
  'right-ring': '#9370DB',
  'right-pinky': '#FF69B4',
}

const keyboardLayout = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

const keyFingerMap: Record<string, string> = {
  '1': 'left-pinky', '2': 'left-ring', '3': 'left-middle', '4': 'left-index', '5': 'left-index',
  '6': 'right-index', '7': 'right-index', '8': 'right-middle', '9': 'right-ring', '0': 'right-pinky',
  'Q': 'left-pinky', 'W': 'left-ring', 'E': 'left-middle', 'R': 'left-index', 'T': 'left-index',
  'Y': 'right-index', 'U': 'right-index', 'I': 'right-middle', 'O': 'right-ring', 'P': 'right-pinky',
  'A': 'left-pinky', 'S': 'left-ring', 'D': 'left-middle', 'F': 'left-index', 'G': 'left-index',
  'H': 'right-index', 'J': 'right-index', 'K': 'right-middle', 'L': 'right-ring',
  'Z': 'left-pinky', 'X': 'left-ring', 'C': 'left-middle', 'V': 'left-index', 'B': 'left-index',
  'N': 'right-index', 'M': 'right-index',
}

// 手指名称映射
const fingerNameMap: Record<string, string> = {
  'left-pinky': '左小指',
  'left-ring': '左无名指',
  'left-middle': '左中指',
  'left-index': '左食指',
  'right-index': '右食指',
  'right-middle': '右中指',
  'right-ring': '右无名指',
  'right-pinky': '右小指',
}

// 朗读单词（Web Speech API）
const speakWord = (word: string) => {
  try {
    const isH5 = typeof window !== 'undefined' && (window as any).speechSynthesis
    if (isH5) {
      const synth = (window as any).speechSynthesis
      synth.cancel() // 先取消之前的朗读
      const utterance = new (window as any).SpeechSynthesisUtterance(word.toLowerCase())
      utterance.lang = 'en-US'
      utterance.rate = 0.8
      utterance.volume = 1
      synth.speak(utterance)
      console.log('[speakWord] 朗读单词:', word.toLowerCase())
    } else {
      console.log('[speakWord] 当前环境不支持 speechSynthesis')
    }
  } catch (e) {
    console.log('[speakWord] 朗读失败', e)
  }
}

// 排名接口返回类型
interface RankItem {
  id: number
  playerName: string
  correctCount: number
  totalAttempts: number
  accuracy: number
  mode: string
  createdAt: string
}

// 音效：正确字母
const playCorrectSound = () => {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
    try {
      const ctx = new (window as any).AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 523.25
      osc.type = 'sine'
      gain.gain.value = 0.3
      osc.start()
      osc.stop(ctx.currentTime + 0.1)
      setTimeout(() => { ctx.close() }, 200)
    } catch (e) { /* ignore */ }
  }
}

// 音效：错误
const playErrorSound = () => {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
    try {
      const ctx = new (window as any).AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 200
      osc.type = 'sawtooth'
      gain.gain.value = 0.2
      osc.start()
      osc.stop(ctx.currentTime + 0.15)
      setTimeout(() => { ctx.close() }, 300)
    } catch (e) { /* ignore */ }
  }
}

// 音效：完成单词
const playWordCompleteSound = () => {
  if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
    try {
      const ctx = new (window as any).AudioContext()
      const notes = [523.25, 659.25, 783.99, 1046.5]
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.frequency.value = freq
        osc.type = 'sine'
        gain.gain.value = 0.25
        osc.start(ctx.currentTime + i * 0.1)
        osc.stop(ctx.currentTime + i * 0.1 + 0.15)
      })
      setTimeout(() => { ctx.close() }, 600)
    } catch (e) { /* ignore */ }
  }
}

const WordPracticePage = () => {

  // 页面状态：select-选词库, game-练习中, result-结果, ranking-排行榜, import-导入词库
  const [pageState, setPageState] = useState<'select' | 'game' | 'result' | 'ranking' | 'import'>('select')
  const [, setCustomWords] = useState<string[]>([])
  const [importText, setImportText] = useState('')

  // 游戏状态
  const [currentWord, setCurrentWord] = useState('')
  const [currentLetterIndex, setCurrentLetterIndex] = useState(0)
  const [letterStatuses, setLetterStatuses] = useState<('pending' | 'correct' | 'wrong')[]>([])
  const [completedWords, setCompletedWords] = useState(0)
  const [totalErrors, setTotalErrors] = useState(0)
  const [totalKeyPresses, setTotalKeyPresses] = useState(0)
  const [correctWords, setCorrectWords] = useState(0)

  // 计时
  const [timeLeft, setTimeLeft] = useState(180) // 3分钟
  const [isPlaying, setIsPlaying] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 反馈
  const [feedback, setFeedback] = useState<{ type: 'correct' | 'wrong' | 'word-complete'; message: string } | null>(null)
  const [highlightKey, setHighlightKey] = useState('')

  // 排行 — 昵称优先使用微信用户昵称，否则从本地存储读取
  const [playerName, setPlayerName] = useState(() => {
    const wxUser = useUserStore.getState().user;
    if (wxUser?.nickname) return wxUser.nickname;
    try { return Taro.getStorageSync('word_practice_player_name') || '' } catch { return '' }
  })
  const [rankings, setRankings] = useState<RankItem[]>([])

  // 保存昵称到本地存储
  const updatePlayerName = (name: string) => {
    setPlayerName(name)
    try { Taro.setStorageSync('word_practice_player_name', name) } catch { /* ignore */ }
  }

  // 词库列表
  const wordListRef = useRef<string[]>([])

  // 获取下一个随机单词
  const getNextWord = useCallback(() => {
    const words = wordListRef.current
    if (words.length === 0) return ''
    return words[Math.floor(Math.random() * words.length)].toLowerCase()
  }, [])

  // 开始新单词
  const startNewWord = useCallback(() => {
    const word = getNextWord()
    setCurrentWord(word)
    setCurrentLetterIndex(0)
    setLetterStatuses(new Array(word.length).fill('pending'))
    if (word.length > 0) {
      setHighlightKey(word[0].toUpperCase())
      speakWord(word)
    }
  }, [getNextWord])

  // 用内置词库开始
  const startWithBuiltIn = () => {
    wordListRef.current = ALL_WORDS
    setPageState('game')
    startGame(ALL_WORDS)
  }

  // 用自定义词库开始
  const startWithCustomWords = () => {
    const text = importText.trim()
    if (!text) return
    // 支持换行分隔和空格分隔
    const words = text.split(/[\s\n]+/).filter(w => w.length > 0)
    if (words.length === 0) return
    setCustomWords(words)
    wordListRef.current = words
    setPageState('game')
    startGame(words)
  }

  // 从剪贴板导入
  const pasteFromClipboard = async () => {
    try {
      const clipText = await Taro.getClipboardData()
      if (clipText.data) {
        setImportText(clipText.data)
      }
    } catch (e) {
      console.log('剪贴板读取失败', e)
    }
  }

  // 开始游戏
  const startGame = (words: string[]) => {
    wordListRef.current = words
    setCompletedWords(0)
    setTotalErrors(0)
    setTotalKeyPresses(0)
    setCorrectWords(0)
    setTimeLeft(180)
    setIsPlaying(true)
    setFeedback(null)

    // 选第一个单词
    const firstWord = words[Math.floor(Math.random() * words.length)].toLowerCase()
    setCurrentWord(firstWord)
    setCurrentLetterIndex(0)
    setLetterStatuses(new Array(firstWord.length).fill('pending'))
    setHighlightKey(firstWord[0].toUpperCase())
    speakWord(firstWord)
  }

  // 倒计时
  useEffect(() => {
    if (!isPlaying || pageState !== 'game') return
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!)
          setIsPlaying(false)
          setPageState('result')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, pageState])

  // 键盘监听
  useEffect(() => {
    if (pageState !== 'game' || !isPlaying) return

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault()
      const key = e.key.toUpperCase()

      // 只处理字母
      if (!/^[A-Z]$/.test(key)) return

      setTotalKeyPresses(prev => prev + 1)
      const targetLetter = currentWord[currentLetterIndex].toUpperCase()

      if (key === targetLetter) {
        // 正确
        playCorrectSound()
        const newStatuses = [...letterStatuses]
        newStatuses[currentLetterIndex] = 'correct'
        setLetterStatuses(newStatuses)

        setFeedback({ type: 'correct', message: '敲击正常！' })

        const nextIndex = currentLetterIndex + 1
        if (nextIndex >= currentWord.length) {
          // 单词完成
          playWordCompleteSound()
          setCorrectWords(prev => prev + 1)
          setCompletedWords(prev => prev + 1)
          setFeedback({ type: 'word-complete', message: `太棒了！${currentWord} 完成！` })

          setTimeout(() => {
            setFeedback(null)
            startNewWord()
          }, 1200)
        } else {
          setCurrentLetterIndex(nextIndex)
          setHighlightKey(currentWord[nextIndex].toUpperCase())
        }
      } else {
        // 错误
        playErrorSound()
        const newStatuses = [...letterStatuses]
        newStatuses[currentLetterIndex] = 'wrong'
        setLetterStatuses(newStatuses)
        setTotalErrors(prev => prev + 1)
        setFeedback({ type: 'wrong', message: `再试一次 (需要 ${targetLetter})` })

        setTimeout(() => {
          const resetStatuses = [...letterStatuses]
          resetStatuses[currentLetterIndex] = 'pending'
          setLetterStatuses(resetStatuses)
          setFeedback(null)
        }, 800)
      }
    }

    // H5 环境使用 keydown 监听
    if (Taro.getEnv() === Taro.ENV_TYPE.WEB) {
      window.addEventListener('keydown', handleKeyDown)
      return () => window.removeEventListener('keydown', handleKeyDown)
    }
  }, [pageState, isPlaying, currentWord, currentLetterIndex, letterStatuses, startNewWord])

  // 小程序环境：隐藏输入框捕获蓝牙键盘输入
  const [inputValue, setInputValue] = useState('')
  const [inputFocus, setInputFocus] = useState(true)
  const isMiniApp = ([Taro.ENV_TYPE.WEAPP, Taro.ENV_TYPE.TT] as string[]).includes(Taro.getEnv() as string)

  // 小程序环境下，失焦后自动重新聚焦
  useEffect(() => {
    if (isMiniApp && !inputFocus) {
      const timer = setTimeout(() => setInputFocus(true), 100)
      return () => clearTimeout(timer)
    }
  }, [inputFocus, isMiniApp])

  const handleMiniAppInput = useCallback((e) => {
    const value = e.detail?.value || ''
    console.log('[WordPractice] miniapp input:', value)
    if (value.length > 0 && pageState === 'game' && isPlaying) {
      const lastChar = value[value.length - 1]
      const key = lastChar.toUpperCase()
      if (!/^[A-Z]$/.test(key)) {
        setInputValue('')
        return
      }

      setTotalKeyPresses(prev => prev + 1)
      const targetLetter = currentWord[currentLetterIndex].toUpperCase()

      if (key === targetLetter) {
        playCorrectSound()
        const newStatuses = [...letterStatuses]
        newStatuses[currentLetterIndex] = 'correct'
        setLetterStatuses(newStatuses)
        setFeedback({ type: 'correct', message: '敲击正常！' })

        const nextIndex = currentLetterIndex + 1
        if (nextIndex >= currentWord.length) {
          playWordCompleteSound()
          setCorrectWords(prev => prev + 1)
          setCompletedWords(prev => prev + 1)
          setFeedback({ type: 'word-complete', message: `太棒了！${currentWord} 完成！` })
          setTimeout(() => {
            setFeedback(null)
            startNewWord()
          }, 1200)
        } else {
          setCurrentLetterIndex(nextIndex)
          setHighlightKey(currentWord[nextIndex].toUpperCase())
        }
      } else {
        playErrorSound()
        const newStatuses = [...letterStatuses]
        newStatuses[currentLetterIndex] = 'wrong'
        setLetterStatuses(newStatuses)
        setTotalErrors(prev => prev + 1)
        setFeedback({ type: 'wrong', message: `再试一次 (需要 ${targetLetter})` })
        setTimeout(() => {
          const resetStatuses = [...letterStatuses]
          resetStatuses[currentLetterIndex] = 'pending'
          setLetterStatuses(resetStatuses)
          setFeedback(null)
        }, 800)
      }
    }
    setInputValue('')
  }, [pageState, isPlaying, currentWord, currentLetterIndex, letterStatuses, startNewWord])

  // 保存成绩
  const saveScore = async () => {
    if (!playerName.trim()) return
    const accuracy = totalKeyPresses > 0 ? Math.round((correctWords / totalKeyPresses) * 100) : 0
    try {
      const { user } = useUserStore.getState();
      await Network.request({
        url: '/api/ranking',
        method: 'POST',
        data: {
          playerName: playerName.trim(),
          correctCount: correctWords,
          totalAttempts: totalKeyPresses,
          accuracy,
          mode: 'word',
          userId: user?.id || undefined,
        },
      })
      fetchRankings()
      setPageState('ranking')
    } catch (err) {
      console.log('保存成绩失败', err)
    }
  }

  // 获取排行榜
  const fetchRankings = async () => {
    try {
      const res = await Network.request({
        url: '/api/ranking',
        method: 'GET',
        data: { mode: 'word' },
      })
      console.log('排行榜数据', res.data)
      setRankings((res.data as any)?.data || [])
    } catch (err) {
      console.log('获取排行榜失败', err)
    }
  }

  // 格式化时间
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  // 返回主页
  const goBack = () => {
    Taro.navigateBack()
  }

  // ====== 选词库页面 ======
  if (pageState === 'select') {
    return (
      <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', padding: '40px 40px' }}>
        <View style={{ maxWidth: '800px', margin: '0 auto' }}>
          {/* 返回按钮 */}
          <View style={{ marginBottom: '30px' }}>
            <Button variant="ghost" onClick={goBack}>
              <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <ArrowLeft size={20} color="#FF9500" />
                <Text style={{ color: '#FF9500' }}>返回</Text>
              </View>
            </Button>
          </View>

          {/* 标题 */}
          <Text style={{ display: 'block', fontSize: '32px', fontWeight: 'bold', color: '#FF9500', marginBottom: '8px' }}>单词练习</Text>
          <Text style={{ display: 'block', fontSize: '18px', color: '#888', marginBottom: '40px' }}>3分钟挑战，看你能打对多少词！</Text>

          {/* 内置词库 */}
          <Card style={{ cursor: 'pointer', marginBottom: '24px' }} onClick={startWithBuiltIn}>
            <CardContent style={{ padding: '32px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '24px' }}>
              <Play size={48} color="#FF9500" />
              <View style={{ flex: 1 }}>
                <Text style={{ display: 'block', fontSize: '22px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>内置词库</Text>
                <Text style={{ display: 'block', fontSize: '16px', color: '#888', marginBottom: '8px' }}>200个高频英语单词，随机出现</Text>
                <Badge style={{ backgroundColor: '#FF9500', color: '#fff' }}>{ALL_WORDS.length} 词</Badge>
              </View>
              <Button className="bg-orange-400 text-white rounded-2xl px-6">
                开始
              </Button>
            </CardContent>
          </Card>

          {/* 教材词库导入 */}
          <Card style={{ cursor: 'pointer' }} onClick={() => setPageState('import')}>
            <CardContent style={{ padding: '32px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '24px' }}>
              <Upload size={48} color="#2196F3" />
              <View style={{ flex: 1 }}>
                <Text style={{ display: 'block', fontSize: '22px', fontWeight: 'bold', color: '#333', marginBottom: '8px' }}>导入自定义词库</Text>
                <Text style={{ display: 'block', fontSize: '16px', color: '#888' }}>从剪贴板粘贴或手动输入单词，空格分隔</Text>
              </View>
              <Button variant="outline" className="rounded-2xl px-6">
                导入
              </Button>
            </CardContent>
          </Card>
        </View>
      </View>
    )
  }

  // ====== 导入词库页面 ======
  if (pageState === 'import') {
    return (
      <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', padding: '40px 40px' }}>
        <View style={{ maxWidth: '600px', margin: '0 auto' }}>
          <View style={{ marginBottom: '30px' }}>
            <Button variant="ghost" onClick={() => setPageState('select')}>
              <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <ArrowLeft size={20} color="#FF9500" />
                <Text style={{ color: '#FF9500' }}>返回选择</Text>
              </View>
            </Button>
          </View>

          <Text style={{ display: 'block', fontSize: '28px', fontWeight: 'bold', color: '#FF9500', marginBottom: '8px' }}>导入自定义词库</Text>
          <Text style={{ display: 'block', fontSize: '16px', color: '#888', marginBottom: '30px' }}>输入单词，空格或换行分隔，导入后立即开始</Text>

          {/* 剪贴板导入 */}
          <View style={{ marginBottom: '20px' }}>
            <Button className="bg-blue-400 text-white rounded-2xl" onClick={pasteFromClipboard}>
              <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <ClipboardPaste size={18} color="#ffffff" />
                <Text style={{ color: '#fff' }}>从剪贴板粘贴</Text>
              </View>
            </Button>
          </View>

          {/* 文本输入框 */}
          <View style={{ marginBottom: '20px' }}>
            <View style={{ backgroundColor: '#f5f5f5', borderRadius: '16px', padding: '16px' }}>
              <textarea
                style={{ width: '100%', minHeight: '200px', border: 'none', backgroundColor: 'transparent', fontSize: '16px', resize: 'vertical', outline: 'none', fontFamily: 'inherit' }}
                placeholder="输入单词，空格或换行分隔&#10;例如：apple banana cat dog elephant"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
              />
            </View>
          </View>

          {/* 预览单词数量 */}
          {importText.trim() && (
            <View style={{ marginBottom: '20px' }}>
              <Badge style={{ backgroundColor: '#4CAF50', color: '#fff' }}>
                已输入 {importText.trim().split(/[\s\n]+/).filter(w => w.length > 0).length} 个单词
              </Badge>
            </View>
          )}

          {/* 开始按钮 */}
          <Button
            className="w-full bg-orange-400 text-white rounded-2xl"
            size="lg"
            disabled={!importText.trim()}
            onClick={startWithCustomWords}
          >
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
              <Play size={20} color="#ffffff" />
              <Text style={{ color: '#fff' }}>开始练习！</Text>
            </View>
          </Button>
        </View>
      </View>
    )
  }

  // ====== 游戏页面 ======
  if (pageState === 'game') {
    const accuracy = totalKeyPresses > 0 ? Math.round(((totalKeyPresses - totalErrors) / totalKeyPresses) * 100) : 0

    return (
      <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', padding: '8px 8px' }}>
        {/* 小程序环境隐藏输入框，捕获蓝牙键盘 */}
        {isMiniApp && (
          <View style={{ position: 'fixed', top: 0, left: 0, width: 1, height: 1, overflow: 'hidden', opacity: 0.01, zIndex: -1 }}>
            <TaroNativeInput
              value={inputValue}
              focus={inputFocus}
              onInput={handleMiniAppInput}
              onFocus={() => { console.log('[WordPractice] input focused'); setInputFocus(true) }}
              onBlur={() => { console.log('[WordPractice] input blurred'); setInputFocus(false) }}
              adjustPosition={false}
              holdKeyboard
              style={{ width: 1, height: 1, fontSize: 1 }}
            />
          </View>
        )}
        <View style={{ maxWidth: '900px', margin: '0 auto' }}>
          {/* 顶部栏 */}
          <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <Button variant="ghost" onClick={() => { setIsPlaying(false); setPageState('select') }}>
              <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '4px' }}>
                <ArrowLeft size={18} color="#FF9500" />
                <Text style={{ color: '#FF9500', fontSize: '14px' }}>返回</Text>
              </View>
            </Button>

            {/* 倒计时 */}
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', backgroundColor: timeLeft <= 30 ? '#FF6B6B' : '#FF9500', borderRadius: '20px', padding: '8px 20px' }}>
              <Timer size={18} color="#ffffff" />
              <Text style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold' }}>{formatTime(timeLeft)}</Text>
            </View>
          </View>

          {/* 反馈悬浮 */}
          {feedback && (
            <View style={{
              position: 'fixed', top: '80px', left: '50%', transform: 'translateX(-50%)',
              zIndex: 100, padding: '10px 24px', borderRadius: '20px',
              backgroundColor: feedback.type === 'correct' ? '#4CAF50' : feedback.type === 'word-complete' ? '#FF9500' : '#FFA726',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}
            >
              <Text style={{ color: '#fff', fontSize: '16px', fontWeight: 'bold' }}>
                {feedback.type === 'correct' && '⭐ '}
                {feedback.type === 'word-complete' && '🎉 '}
                {feedback.type === 'wrong' && '💪 '}
                {feedback.message}
              </Text>
            </View>
          )}

          {/* 统计栏 */}
          <View style={{ display: 'flex', flexDirection: 'row', gap: '16px', marginBottom: '20px', justifyContent: 'center' }}>
            <Badge style={{ backgroundColor: '#4CAF50', color: '#fff', fontSize: '14px', padding: '6px 14px' }}>
              完成词数 {completedWords}
            </Badge>
            <Badge style={{ backgroundColor: '#2196F3', color: '#fff', fontSize: '14px', padding: '6px 14px' }}>
              正确 {totalKeyPresses - totalErrors}
            </Badge>
            <Badge style={{ backgroundColor: '#FFA726', color: '#fff', fontSize: '14px', padding: '6px 14px' }}>
              错误 {totalErrors}
            </Badge>
            <Badge style={{ backgroundColor: '#9C27B0', color: '#fff', fontSize: '14px', padding: '6px 14px' }}>
              正确率 {accuracy}%
            </Badge>
          </View>

          {/* 单词展示区 */}
          <Card style={{ marginBottom: '24px' }}>
            <CardContent style={{ padding: '40px', textAlign: 'center' }}>
              <Text style={{ display: 'block', fontSize: '14px', color: '#888', marginBottom: '16px' }}>请输入以下单词</Text>
              <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center', gap: '4px', flexWrap: 'wrap' }}>
                {currentWord.split('').map((letter, i) => (
                  <View key={i} style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    width: '56px', height: '64px', borderRadius: '12px',
                    fontSize: '36px', fontWeight: 'bold',
                    backgroundColor: letterStatuses[i] === 'correct' ? '#C8E6C9'
                      : letterStatuses[i] === 'wrong' ? '#FFE0B2'
                      : i === currentLetterIndex ? '#FFF3E0' : '#F5F5F5',
                    border: i === currentLetterIndex ? '3px solid #FF9500' : '2px solid #E0E0E0',
                    color: letterStatuses[i] === 'correct' ? '#2E7D32'
                      : letterStatuses[i] === 'wrong' ? '#E65100'
                      : '#333',
                    transition: 'all 0.2s ease',
                    boxShadow: letterStatuses[i] === 'correct' ? '0 0 12px rgba(76,175,80,0.5)'
                      : letterStatuses[i] === 'wrong' ? '0 0 12px rgba(255,167,38,0.5)'
                      : 'none',
                  }}
                  >
                    <Text style={{ fontSize: '36px', fontWeight: 'bold' }}>{letter}</Text>
                    {letterStatuses[i] === 'correct' && <Text style={{ position: 'absolute', top: '2px', right: '4px', fontSize: '12px' }}>✓</Text>}
                  </View>
                ))}
              </View>
              {/* 当前目标手指提示 */}
              {currentWord[currentLetterIndex] && keyFingerMap[currentWord[currentLetterIndex].toUpperCase()] && (
                <View style={{ marginTop: '16px' }}>
                  <Text style={{ fontSize: '14px', color: '#888' }}>
                    提示：用
                    <Text style={{ color: fingerColorMap[keyFingerMap[currentWord[currentLetterIndex].toUpperCase()]], fontWeight: 'bold' }}>
                      {keyFingerMap[currentWord[currentLetterIndex].toUpperCase()].replace('-', ' ').replace('left', '左').replace('right', '右').replace('pinky', '小指').replace('ring', '无名指').replace('middle', '中指').replace('index', '食指')}
                    </Text>
                    按 {currentWord[currentLetterIndex]}
                  </Text>
                </View>
              )}
            </CardContent>
          </Card>

          {/* 键盘布局 - 真实键盘错位布局，纯百分比，所有键物理尺寸一致 */}
          <View style={{ width: '100%' }} id="word-kb-container">
            <View className="flex flex-col items-center">
              {(() => {
                const maxKeys = 10
                const scale = 0.8 // 整体缩放系数
                const baseGapPct = 0.4
                const baseKeyPct = (100 - (maxKeys - 1) * baseGapPct) / maxKeys
                const refKeyPct = baseKeyPct * scale
                const refGapPct = baseGapPct * scale
                const rowOffsets = [0, 0, 0.75, 1.75]
                const rowWidthPcts = keyboardLayout.map((row) => row.length * refKeyPct + (row.length - 1) * refGapPct)
                const rowKeyPcts = keyboardLayout.map((_, i) => (refKeyPct / rowWidthPcts[i]) * 100)
                const rowGapPcts = keyboardLayout.map((_, i) => (refGapPct / rowWidthPcts[i]) * 100)
                const rowMarginLeftPcts = keyboardLayout.map((_, i) => {
                  const offset = rowOffsets[i] || 0
                  return offset > 0 ? offset * refKeyPct : 0
                })
                const keyFontSize = Math.max(12, Math.floor(refKeyPct * 0.4 * 7.5))
                return keyboardLayout.map((row, rowIndex) => {
                  const isLastRow = rowIndex === keyboardLayout.length - 1
                  return (
                    <View
                      key={rowIndex}
                      className="flex flex-row"
                      style={{
                        gap: `${rowGapPcts[rowIndex]}%`,
                        width: `${rowWidthPcts[rowIndex]}%`,
                        marginLeft: rowMarginLeftPcts[rowIndex] > 0 ? `${rowMarginLeftPcts[rowIndex]}%` : '0',
                        marginBottom: isLastRow ? '0' : `${refGapPct}%`,
                      }}
                    >
                      {row.map(key => {
                        const finger = keyFingerMap[key] || ''
                        const color = fingerColorMap[finger] || '#ccc'
                        const isHighlight = key === highlightKey
                        return (
                          <View
                            key={key}
                            className={`flex-shrink-0 relative rounded-xl transition-all ${
                              isHighlight ? 'shadow-lg' : ''
                            }`}
                            style={{
                              width: `${rowKeyPcts[rowIndex]}%`,
                              height: 0,
                              paddingBottom: `${rowKeyPcts[rowIndex]}%`,
                              backgroundColor: isHighlight ? '#FF9500' : color,
                              border: isHighlight ? '3px solid #FF9500' : '1px solid rgba(0,0,0,0.1)',
                              transform: isHighlight ? 'scale(1.08)' : 'scale(1)',
                              overflow: 'hidden',
                            }}
                          >
                            <View
                              style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Text
                                className="block font-bold"
                                style={{ color: isHighlight ? '#FF9500' : '#FFFFFF', fontSize: keyFontSize }}
                              >
                                {key.toLowerCase()}
                              </Text>
                            </View>
                          </View>
                        )
                      })}
                    </View>
                  )
                })
              })()}
            </View>
          </View>

          {/* 手指分工说明 */}
          <Card className="bg-white rounded-2xl shadow-md w-full max-w-full mx-auto">
            <CardContent className="p-3">
              <Text className="block text-base font-semibold text-gray-700 mb-2">手指分工说明</Text>
              <View className="flex flex-row gap-3 flex-wrap">
                {Object.entries(fingerColorMap).map(([finger, color]) => (
                  <View key={finger} className="flex flex-row items-center gap-2">
                    <View
                      className="rounded-lg"
                      style={{ width: '20px', height: '20px', backgroundColor: color }}
                    />
                    <Text className="block text-sm text-gray-600">{fingerNameMap[finger] || finger}</Text>
                  </View>
                ))}
              </View>
            </CardContent>
          </Card>
        </View>
      </View>
    )
  }

  // ====== 结果页面 ======
  if (pageState === 'result') {
    const accuracy = totalKeyPresses > 0 ? Math.round(((totalKeyPresses - totalErrors) / totalKeyPresses) * 100) : 0
    const wordsPerMinute = Math.round(correctWords / 3 * 10) / 10 // 3分钟 → 每分钟词数
    const charsPerMinute = Math.round((totalKeyPresses - totalErrors) / 3) // 3分钟 → 每分钟字符数

    return (
      <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', padding: '40px 40px' }}>
        <View style={{ maxWidth: '500px', margin: '0 auto' }}>
          <Text style={{ display: 'block', fontSize: '32px', fontWeight: 'bold', color: '#FF9500', textAlign: 'center', marginBottom: '8px' }}>🎉 比赛结束！</Text>
          <Text style={{ display: 'block', fontSize: '16px', color: '#888', textAlign: 'center', marginBottom: '32px' }}>3分钟挑战完成</Text>

          {/* 成绩卡 */}
          <Card style={{ marginBottom: '24px' }}>
            <CardContent style={{ padding: '32px', textAlign: 'center' }}>
              <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-around', marginBottom: '20px' }}>
                <View>
                  <Text style={{ display: 'block', fontSize: '36px', fontWeight: 'bold', color: '#4CAF50' }}>{correctWords}</Text>
                  <Text style={{ display: 'block', fontSize: '14px', color: '#888' }}>正确词数</Text>
                </View>
                <View>
                  <Text style={{ display: 'block', fontSize: '36px', fontWeight: 'bold', color: '#2196F3' }}>{wordsPerMinute}</Text>
                  <Text style={{ display: 'block', fontSize: '14px', color: '#888' }}>词/分钟</Text>
                </View>
                <View>
                  <Text style={{ display: 'block', fontSize: '36px', fontWeight: 'bold', color: '#00CED1' }}>{charsPerMinute}</Text>
                  <Text style={{ display: 'block', fontSize: '14px', color: '#888' }}>字符/分钟</Text>
                </View>
              </View>
              <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-around' }}>
                <View>
                  <Text style={{ display: 'block', fontSize: '20px', fontWeight: 'bold', color: '#9C27B0' }}>{accuracy}%</Text>
                  <Text style={{ display: 'block', fontSize: '14px', color: '#888' }}>正确率</Text>
                </View>
                <View>
                  <Text style={{ display: 'block', fontSize: '20px', fontWeight: 'bold', color: '#FF9500' }}>{totalKeyPresses}</Text>
                  <Text style={{ display: 'block', fontSize: '14px', color: '#888' }}>总按键数</Text>
                </View>
                <View>
                  <Text style={{ display: 'block', fontSize: '20px', fontWeight: 'bold', color: '#FF6B6B' }}>{totalErrors}</Text>
                  <Text style={{ display: 'block', fontSize: '14px', color: '#888' }}>错误数</Text>
                </View>
              </View>
            </CardContent>
          </Card>

          {/* 昵称输入 */}
          <Card style={{ marginBottom: '24px' }}>
            <CardContent style={{ padding: '20px' }}>
              <Text style={{ display: 'block', fontSize: '16px', color: '#333', marginBottom: '12px' }}>输入昵称，保存成绩到排行榜</Text>
              <View style={{ backgroundColor: '#f5f5f5', borderRadius: '12px', padding: '12px 16px' }}>
                <Input
                  style={{ width: '100%', fontSize: '16px', backgroundColor: 'transparent' }}
                  placeholder="输入你的昵称（下次自动记住）"
                  value={playerName}
                  onInput={(e) => updatePlayerName(e.detail.value)}
                />
              </View>
            </CardContent>
          </Card>

          {/* 操作按钮 */}
          <View style={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
            <View style={{ flex: 1 }}>
              <Button className="w-full bg-orange-400 text-white rounded-2xl" size="lg" onClick={saveScore} disabled={!playerName.trim()}>
                <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                  <Trophy size={18} color="#ffffff" />
                  <Text style={{ color: '#fff' }}>保存成绩</Text>
                </View>
              </Button>
            </View>
            <View style={{ flex: 1 }}>
              <Button className="w-full bg-blue-400 text-white rounded-2xl" size="lg" onClick={() => { fetchRankings(); setPageState('ranking') }}>
                <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
                  <Star size={18} color="#ffffff" />
                  <Text style={{ color: '#fff' }}>查看排行榜</Text>
                </View>
              </Button>
            </View>
          </View>

          <View style={{ marginTop: '16px' }}>
            <Button className="w-full bg-gray-200 text-gray-600 rounded-2xl" size="lg" onClick={() => setPageState('select')}>
              <Text>返回选词库</Text>
            </Button>
          </View>
        </View>
      </View>
    )
  }

  // ====== 排行榜页面 ======
  if (pageState === 'ranking') {
    return (
      <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', padding: '40px 40px' }}>
        <View style={{ maxWidth: '600px', margin: '0 auto' }}>
          <View style={{ marginBottom: '30px' }}>
            <Button variant="ghost" onClick={() => setPageState('result')}>
              <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
                <ArrowLeft size={20} color="#FF9500" />
                <Text style={{ color: '#FF9500' }}>返回</Text>
              </View>
            </Button>
          </View>

          <Text style={{ display: 'block', fontSize: '28px', fontWeight: 'bold', color: '#FF9500', textAlign: 'center', marginBottom: '24px' }}>🏆 单词练习排行榜</Text>

          {rankings.length > 0 ? (
            <View style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {rankings.map((item, index) => (
                <Card key={item.id} style={{ backgroundColor: index < 3 ? ['#FFF8E1', '#F5F5F5', '#FFF3E0'][index] : '#fff' }}>
                  <CardContent style={{ padding: '16px 20px', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px' }}>
                    <Text style={{ fontSize: '24px', fontWeight: 'bold', color: index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : index === 2 ? '#CD7F32' : '#999', width: '36px', textAlign: 'center' }}>
                      {index < 3 ? ['🥇', '🥈', '🥉'][index] : `${index + 1}`}
                    </Text>
                    <View style={{ flex: 1 }}>
                      <Text style={{ display: 'block', fontSize: '18px', fontWeight: 'bold', color: '#333' }}>{item.playerName}</Text>
                      <Text style={{ display: 'block', fontSize: '13px', color: '#888' }}>正确率 {item.accuracy}%</Text>
                    </View>
                    <Text style={{ fontSize: '24px', fontWeight: 'bold', color: '#FF9500' }}>{item.correctCount} 词</Text>
                  </CardContent>
                </Card>
              ))}
            </View>
          ) : (
            <Card>
              <CardContent style={{ padding: '40px', textAlign: 'center' }}>
                <Text style={{ display: 'block', fontSize: '18px', color: '#888' }}>暂无排行数据</Text>
              </CardContent>
            </Card>
          )}

          <View style={{ marginTop: '24px' }}>
            <Button className="w-full bg-orange-400 text-white rounded-2xl" size="lg" onClick={() => setPageState('select')}>
              <Text style={{ color: '#fff' }}>再来一次！</Text>
            </Button>
          </View>
        </View>
      </View>
    )
  }

  return null
}

export default WordPracticePage
