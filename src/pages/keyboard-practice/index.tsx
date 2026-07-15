import { useState, useEffect, useCallback, useRef } from 'react'
// eslint-disable-next-line no-restricted-syntax
import { View, Text, Input as TaroNativeInput } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, RefreshCw, Trophy, Play, X } from 'lucide-react-taro'
import { Network } from '@/network'
import { useUserStore } from '@/stores/user'

// 标准键盘手指分工映射
const fingerColorMap = {
  'left-pinky': '#FF6B6B',     // 左小指 - 红色
  'left-ring': '#FFA500',      // 左无名指 - 橙色
  'left-middle': '#FFD700',    // 左中指 - 金色
  'left-index': '#32CD32',     // 左食指 - 绿色
  'right-index': '#00CED1',    // 右食指 - 蓝绿色
  'right-middle': '#4169E1',   // 右中指 - 蓝色
  'right-ring': '#9370DB',     // 右无名指 - 紫色
  'right-pinky': '#FF69B4',    // 右小指 - 粉色
}

// 键盘按键布局（QWERTY）
const keyboardLayout = [
  // 第一行：数字键
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  // 第二行：字母第一行
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  // 第三行：字母第二行
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  // 第四行：字母第三行
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
]

// 每个按键对应的手指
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

// 排名接口返回类型
interface RankItem {
  id: number
  playerName: string
  score: number
  accuracy: number
  createdAt: string
}

// 每日时长限制（1小时 = 3600秒，预览测试阶段设为24小时）
const DAILY_LIMIT_SECONDS = 86400
const STORAGE_KEY_DAILY_PLAY_TIME = 'wukong_daily_play_time'

// 手指中文名
const getFingerName = (finger: string): string => {
  const map: Record<string, string> = {
    'left-pinky': '左小指', 'left-ring': '左无名指', 'left-middle': '左中指', 'left-index': '左食指',
    'right-index': '右食指', 'right-middle': '右中指', 'right-ring': '右无名指', 'right-pinky': '右小指',
  }
  return map[finger] || finger
}

const KeyboardPracticePage = () => {
  const [currentKey, setCurrentKey] = useState<string | null>(null)
  const [targetKey, setTargetKey] = useState<string>('A')
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [showFingerGuide, setShowFingerGuide] = useState(true)

  // 比赛模式相关状态
  const [mode, setMode] = useState<'practice' | 'race'>('practice')
  const [raceState, setRaceState] = useState<'idle' | 'countdown' | 'racing' | 'finished'>('idle')
  const [raceTimeLeft, setRaceTimeLeft] = useState(60)
  const [raceCorrectCount, setRaceCorrectCount] = useState(0)
  const [raceTotalCount, setRaceTotalCount] = useState(0)
  const [rankings, setRankings] = useState<RankItem[]>([])
  const [showRankings, setShowRankings] = useState(false)
  const [playerName, setPlayerName] = useState('')


  // 每日时长限制相关
  const [isTimeExceeded, setIsTimeExceeded] = useState(false)
  const [dailyUsedSeconds, setDailyUsedSeconds] = useState(0)
  const dailyTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 音频上下文（用于音效）
  const audioContextRef = useRef<AudioContext | null>(null)
  const raceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // 清除旧的时长记录（兼容旧版限制）
  useEffect(() => {
    try {
      Taro.removeStorageSync(STORAGE_KEY_DAILY_PLAY_TIME)
    } catch {
      // ignore
    }
  }, [])

  // 获取今日已用时间
  const getTodayUsedSeconds = (): number => {
    try {
      const stored = Taro.getStorageSync(STORAGE_KEY_DAILY_PLAY_TIME)
      if (!stored) return 0
      const data = JSON.parse(stored)
      const today = new Date().toISOString().split('T')[0]
      if (data.date !== today) return 0
      return data.seconds || 0
    } catch {
      return 0
    }
  }

  // 保存今日已用时间
  const saveTodayUsedSeconds = (seconds: number) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      Taro.setStorageSync(STORAGE_KEY_DAILY_PLAY_TIME, JSON.stringify({ date: today, seconds }))
    } catch {
      // ignore
    }
  }

  // 检查并启动每日计时器
  useEffect(() => {
    const used = getTodayUsedSeconds()
    setDailyUsedSeconds(used)

    if (used >= DAILY_LIMIT_SECONDS) {
      setIsTimeExceeded(true)
      return
    }

    dailyTimerRef.current = setInterval(() => {
      const currentUsed = getTodayUsedSeconds()
      const newUsed = currentUsed + 1
      saveTodayUsedSeconds(newUsed)
      setDailyUsedSeconds(newUsed)

      if (newUsed >= DAILY_LIMIT_SECONDS) {
        setIsTimeExceeded(true)
        if (dailyTimerRef.current) {
          clearInterval(dailyTimerRef.current)
        }
      }
    }, 1000)

    return () => {
      if (dailyTimerRef.current) {
        clearInterval(dailyTimerRef.current)
      }
    }
  }, [])

  const remainingSeconds = Math.max(0, DAILY_LIMIT_SECONDS - dailyUsedSeconds)

  // 初始化音频上下文
  useEffect(() => {
    if (Taro.getEnv() === Taro.ENV_TYPE.WEB) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
  }, [])

  // 播放正确音效
  const playCorrectSound = useCallback(() => {
    if (!audioContextRef.current) return
    const ctx = audioContextRef.current
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    oscillator.frequency.setValueAtTime(523.25, ctx.currentTime)
    oscillator.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1)
    oscillator.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2)
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.3)
  }, [])

  // 播放错误音效
  const playIncorrectSound = useCallback(() => {
    if (!audioContextRef.current) return
    const ctx = audioContextRef.current
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)
    oscillator.frequency.setValueAtTime(200, ctx.currentTime)
    oscillator.frequency.setValueAtTime(150, ctx.currentTime + 0.15)
    gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + 0.3)
  }, [])

  // 生成随机目标键
  const generateTarget = useCallback(() => {
    const allKeys = keyboardLayout.flat()
    const randomKey = allKeys[Math.floor(Math.random() * allKeys.length)]
    setTargetKey(randomKey)
    setCurrentKey(null)
    setFeedback(null)
  }, [])

  // 键盘事件处理（H5环境）
  useEffect(() => {
    if (Taro.getEnv() !== Taro.ENV_TYPE.WEB) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTimeExceeded) return
      if (mode === 'race' && raceState !== 'racing') return

      const key = e.key.toUpperCase()
      setCurrentKey(key)
      setTotalCount((prev) => prev + 1)
      if (mode === 'race') setRaceTotalCount((prev) => prev + 1)

      if (key === targetKey) {
        setFeedback('correct')
        setCorrectCount((prev) => prev + 1)
        if (mode === 'race') setRaceCorrectCount((prev) => prev + 1)
        playCorrectSound()
        setTimeout(() => generateTarget(), 300)
      } else {
        setFeedback('incorrect')
        playIncorrectSound()
        setTimeout(() => {
          setCurrentKey(null)
          setFeedback(null)
        }, 300)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [targetKey, isTimeExceeded, mode, raceState, generateTarget, playCorrectSound, playIncorrectSound])

  // 小程序蓝牙键盘输入处理
  const [inputFocus, setInputFocus] = useState(true)
  const [hiddenInput, setHiddenInput] = useState('')
  const isMiniApp = Taro.getEnv() === Taro.ENV_TYPE.WEAPP || Taro.getEnv() === Taro.ENV_TYPE.TT

  useEffect(() => {
    if (!isMiniApp) return
    if (!inputFocus) {
      const t = setTimeout(() => setInputFocus(true), 100)
      return () => clearTimeout(t)
    }
  }, [inputFocus, isMiniApp])

  const handleMiniAppInput = (e: any) => {
    if (isTimeExceeded) return
    if (mode === 'race' && raceState !== 'racing') return

    const value = e.detail?.value || ''
    if (!value) return

    const key = value.slice(-1).toUpperCase()
    setHiddenInput('')
    setCurrentKey(key)
    setTotalCount((prev) => prev + 1)
    if (mode === 'race') setRaceTotalCount((prev) => prev + 1)

    if (key === targetKey) {
      setFeedback('correct')
      setCorrectCount((prev) => prev + 1)
      if (mode === 'race') setRaceCorrectCount((prev) => prev + 1)
      playCorrectSound()
      setTimeout(() => generateTarget(), 300)
    } else {
      setFeedback('incorrect')
      playIncorrectSound()
      setTimeout(() => {
        setCurrentKey(null)
        setFeedback(null)
      }, 300)
    }
  }

  // 计算正确率
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0
  const raceAccuracy = raceTotalCount > 0 ? Math.round((raceCorrectCount / raceTotalCount) * 100) : 0

  // 比赛模式相关函数
  const startRaceCountdown = () => {
    setRaceState('countdown')
    let count = 3
    const timer = setInterval(() => {
      count--
      if (count <= 0) {
        clearInterval(timer)
        setRaceState('racing')
        setRaceCorrectCount(0)
        setRaceTotalCount(0)
        setRaceTimeLeft(60)
        generateTarget()
      }
    }, 1000)
  }

  useEffect(() => {
    if (raceState !== 'racing') return
    raceTimerRef.current = setInterval(() => {
      setRaceTimeLeft((prev) => {
        if (prev <= 1) {
          setRaceState('finished')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => {
      if (raceTimerRef.current) clearInterval(raceTimerRef.current)
    }
  }, [raceState])

  // 获取排行榜
  const fetchRankings = async () => {
    try {
      const res = await Network.request({
        url: '/api/ranking',
        data: { limit: 20, mode: 'key' },
      })
      console.log('Rankings:', res.data)
      setRankings((res.data as any)?.data || [])
      setShowRankings(true)
    } catch (e) {
      console.error('Failed to fetch rankings:', e)
    }
  }

  // 保存比赛成绩
  const saveRaceScore = async () => {
    if (!playerName.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }
    try {
      const { user } = useUserStore.getState();
      await Network.request({
        url: '/api/ranking',
        method: 'POST',
        data: {
          playerName: playerName.trim(),
          correctCount: raceCorrectCount,
          totalAttempts: raceTotalCount,
          accuracy: raceAccuracy,
          mode: 'key',
          userId: user?.id || undefined,
        },
      })
      Taro.setStorageSync('wukong_race_player_name', playerName.trim())
      await fetchRankings()
    } catch (e) {
      console.error('Failed to save score:', e)
    }
  }

  // 恢复昵称（优先使用微信用户昵称）
  useEffect(() => {
    const { user } = useUserStore.getState();
    if (user?.nickname) {
      setPlayerName(user.nickname);
    } else {
      const saved = Taro.getStorageSync('wukong_race_player_name')
      if (saved) setPlayerName(saved)
    }
  }, [])

  // 键盘渲染辅助函数（真实键盘错位布局，纯百分比，所有键物理尺寸一致）
  const renderKeyboard = () => {
    const maxKeys = 10
    const scale = 0.8 // 整体缩放系数
    const baseGapPct = 0.4 // 基准间隙占容器宽度的百分比
    const baseKeyPct = (100 - (maxKeys - 1) * baseGapPct) / maxKeys // 基准键宽 ≈ 9.64%
    const refKeyPct = baseKeyPct * scale // 缩放后键宽
    const refGapPct = baseGapPct * scale // 缩放后间隙
    // 行偏移（模拟真实键盘错位，单位：refKeyPct）
    const rowOffsets = [0, 0, 0.75, 1.75]
    // 每行占容器的宽度百分比
    const rowWidthPcts = keyboardLayout.map((row) => {
      const n = row.length
      return n * refKeyPct + (n - 1) * refGapPct
    })
    // 每行内部键宽和间隙占该行的百分比（保证所有行键物理尺寸一致）
    const rowKeyPcts = keyboardLayout.map((_row, i) => (refKeyPct / rowWidthPcts[i]) * 100)
    const rowGapPcts = keyboardLayout.map((_row, i) => (refGapPct / rowWidthPcts[i]) * 100)
    // 每行偏移占容器宽度的百分比（用作 marginLeft，不影响内容区宽度）
    const rowMarginLeftPcts = keyboardLayout.map((_row, i) => {
      const offset = rowOffsets[i] || 0
      return offset > 0 ? offset * refKeyPct : 0
    })
    // 字号：基于 refKeyPct 估算
    const fontSize = Math.max(12, Math.floor(refKeyPct * 0.4 * 7.5))

    return (
      <View style={{ width: '100%' }} id="kb-container">
        <View className="flex flex-col items-center">
          {keyboardLayout.map((row, rowIndex) => {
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
                {row.map((key) => {
                  const finger = keyFingerMap[key]
                  const isTarget = key === targetKey
                  const isPressed = key === currentKey
                  return (
                    <View
                      key={key}
                      className={`flex-shrink-0 relative rounded-xl transition-all ${isTarget ? 'shadow-lg' : ''}`}
                      style={{
                        width: `${rowKeyPcts[rowIndex]}%`,
                        height: 0,
                        paddingBottom: `${rowKeyPcts[rowIndex]}%`,
                        backgroundColor: isPressed
                          ? (feedback === 'correct' ? '#4CAF50' : '#FFA726')
                          : fingerColorMap[finger],
                        border: isTarget ? '3px solid #FF9500' : '1px solid rgba(0,0,0,0.1)',
                        transform: isTarget ? 'scale(1.08)' : 'scale(1)',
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
                          style={{ color: isTarget ? '#FF9500' : '#FFFFFF', fontSize }}
                        >
                          {key}
                        </Text>
                      </View>
                    </View>
                  )
                })}
              </View>
            )
          })}
        </View>
      </View>
    )
  }

  // 每日时长超限提示
  if (isTimeExceeded) {
    return (
      <View className="flex flex-col items-center justify-center h-screen bg-orange-50 px-4">
        <Text className="block text-3xl mb-4">⏰</Text>
        <Text className="block text-xl font-bold text-gray-700 mb-2">今日练习时间已用完</Text>
        <Text className="block text-sm text-gray-500 mb-6">每天最多练习1小时，明天再来吧！</Text>
        <Button className="rounded-2xl" onClick={() => Taro.navigateBack()}>
          <ArrowLeft size={18} color="#666" className="mr-2" />
          返回首页
        </Button>
      </View>
    )
  }

  return (
    <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', display: 'flex', flexDirection: 'column' }}>
      {/* 顶部操作栏 */}
      <View className="flex flex-row items-center justify-between px-2 py-2">
        <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => Taro.navigateBack()}>
          <ArrowLeft size={20} color="#666" />
        </Button>

        <View className="flex flex-row gap-2">
          {/* 模式切换 */}
          <View className="flex flex-row bg-white rounded-2xl p-1 shadow-sm">
            <Button
              size="sm"
              variant={mode === 'practice' ? 'default' : 'ghost'}
              className={`rounded-xl text-sm px-4 ${mode === 'practice' ? 'bg-blue-400' : ''}`}
              onClick={() => {
                setMode('practice')
                setRaceState('idle')
                generateTarget()
              }}
            >
              练习
            </Button>
            <Button
              size="sm"
              variant={mode === 'race' ? 'default' : 'ghost'}
              className={`rounded-xl text-sm px-4 ${mode === 'race' ? 'bg-orange-400' : ''}`}
              onClick={() => setMode('race')}
            >
              <Trophy size={14} color={mode === 'race' ? '#fff' : '#FF9500'} className="mr-1" />
              比赛
            </Button>
          </View>

          <Button
            variant="ghost"
            size="sm"
            className="rounded-xl"
            onClick={() => setShowFingerGuide(!showFingerGuide)}
          >
            {showFingerGuide ? '隐藏' : '显示'}手指
          </Button>
        </View>
      </View>

      {/* 剩余时间提示 */}
      <View className="px-2 pb-1">
        <Text className="block text-xs text-gray-400">
          今日剩余：{Math.floor(remainingSeconds / 60)}分{remainingSeconds % 60}秒
        </Text>
      </View>

      {/* 练习模式 */}
      {mode === 'practice' && (
        <View className="flex flex-col flex-1 px-2 py-2">
          {/* 目标键提示 */}
          <Card className="bg-white rounded-2xl shadow-md mb-3 w-full max-w-full mx-auto">
            <CardContent className="p-3 flex flex-col items-center gap-2">
              <Text className="block text-sm text-gray-500">请按下</Text>
              <Text className="block text-5xl font-bold text-orange-500">{targetKey}</Text>
              {showFingerGuide && (
                <Text className="block text-sm text-gray-500">
                  用 {getFingerName(keyFingerMap[targetKey])} 按下
                </Text>
              )}
            </CardContent>
          </Card>


        {/* 悬浮反馈提示 */}
        {feedback && (
          <View
            style={{
              position: 'fixed',
              top: '15%',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1000,
            }}
          >
            <View
              className={`rounded-2xl px-6 py-3 shadow-lg ${feedback === 'correct' ? 'bg-green-500' : 'bg-orange-500'}`}
            >
              <Text className="block text-white text-lg font-bold text-center">
                {feedback === 'correct' ? '✓ 正确！' : `✗ 请按 ${targetKey}`}
              </Text>
            </View>
          </View>
        )}

        {/* 小程序隐藏Input - 捕获蓝牙键盘输入 */}
        {isMiniApp && (
          <TaroNativeInput
            value={hiddenInput}
            focus={inputFocus}
            onInput={handleMiniAppInput}
            onBlur={() => setInputFocus(false)}
            adjustPosition={false}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: '1px',
              height: '1px',
              opacity: 0.01,
              overflow: 'hidden',
              zIndex: -1,
            }}
          />
        )}

        {/* 键盘布局 */}
        {renderKeyboard()}

        {/* 手指颜色说明 */}
        {showFingerGuide && (
          <Card className="bg-white rounded-2xl shadow-md mb-3 w-full max-w-full mx-auto">
            <CardContent className="p-3">
              <Text className="block text-lg font-semibold text-gray-700 mb-4">手指分工说明</Text>
              <View className="flex flex-row gap-4 flex-wrap">
                {Object.entries(fingerColorMap).map(([finger, color]) => (
                  <View key={finger} className="flex flex-row items-center gap-2">
                    <View
                      className="rounded-lg"
                      style={{ width: '20px', height: '20px', backgroundColor: color }}
                    />
                    <Text className="block text-sm text-gray-600">{getFingerName(finger)}</Text>
                  </View>
                ))}
              </View>
            </CardContent>
          </Card>
        )}

        {/* 成绩统计 */}
        <Card className="bg-white rounded-2xl shadow-md mb-3 w-full max-w-full mx-auto">
          <CardContent className="p-4 flex flex-row justify-around">
            <View className="flex flex-col items-center gap-1">
              <Text className="block text-base text-gray-500">正确次数</Text>
              <Text className="block text-2xl font-bold text-green-500">{correctCount}</Text>
            </View>
            <View className="flex flex-col items-center gap-1">
              <Text className="block text-base text-gray-500">总尝试</Text>
              <Text className="block text-2xl font-bold text-gray-700">{totalCount}</Text>
            </View>
            <View className="flex flex-col items-center gap-1">
              <Text className="block text-base text-gray-500">正确率</Text>
              <Text className="block text-2xl font-bold text-blue-400">{accuracy}%</Text>
            </View>
          </CardContent>
        </Card>

        {/* 操作按钮 */}
        <View className="flex flex-row gap-3 justify-center">
          <Button
            size="lg"
            className="rounded-2xl bg-green-400 text-white text-lg px-8 py-4"
            onClick={generateTarget}
          >
            <RefreshCw size={20} color="#FFFFFF" className="mr-2" />
            换一个
          </Button>
        </View>
      </View>
    )}

    {/* 比赛模式 */}
    {mode === 'race' && (
      <View className="flex flex-col flex-1 px-2 py-2">
        {/* 比赛倒计时/进行中 */}
        {raceState === 'countdown' && (
          <View className="flex items-center justify-center" style={{ height: '60%' }}>
            <Text className="block text-8xl font-bold text-orange-500">3</Text>
          </View>
        )}

        {(raceState === 'racing' || raceState === 'idle') && (
          <>
            {/* 计时和目标键 */}
            <Card className="bg-white rounded-2xl shadow-md mb-3 w-full max-w-full mx-auto">
              <CardContent className="p-3 flex flex-row items-center justify-around">
                <View className="flex flex-col items-center gap-1">
                  <Text className="block text-sm text-gray-500">剩余时间</Text>
                  <Text className={`block text-3xl font-bold ${raceTimeLeft <= 10 ? 'text-red-500' : 'text-orange-500'}`}>
                    {raceTimeLeft}s
                  </Text>
                </View>
                {raceState === 'racing' && (
                  <>
                    <View className="flex flex-col items-center gap-1">
                      <Text className="block text-sm text-gray-500">目标键</Text>
                      <Text className="block text-5xl font-bold text-orange-500">{targetKey}</Text>
                    </View>
                    <View className="flex flex-col items-center gap-1">
                      <Text className="block text-sm text-gray-500">正确/总</Text>
                      <Text className="block text-2xl font-bold text-gray-700">
                        {raceCorrectCount}/{raceTotalCount}
                      </Text>
                    </View>
                  </>
                )}
              </CardContent>
            </Card>

            {/* 悬浮反馈提示 */}
            {feedback && (
              <View
                style={{
                  position: 'fixed',
                  top: '15%',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 1000,
                }}
              >
                <View
                  className={`rounded-2xl px-6 py-3 shadow-lg ${feedback === 'correct' ? 'bg-green-500' : 'bg-orange-500'}`}
                >
                  <Text className="block text-white text-lg font-bold text-center">
                    {feedback === 'correct' ? '✓ 正确！' : `✗ 请按 ${targetKey}`}
                  </Text>
                </View>
              </View>
            )}

            {/* 小程序隐藏Input */}
            {isMiniApp && (
              <TaroNativeInput
                value={hiddenInput}
                focus={inputFocus}
                onInput={handleMiniAppInput}
                onBlur={() => setInputFocus(false)}
                adjustPosition={false}
                style={{
                  position: 'fixed',
                  left: 0,
                  top: 0,
                  width: '1px',
                  height: '1px',
                  opacity: 0.01,
                  overflow: 'hidden',
                  zIndex: -1,
                }}
              />
            )}

            {/* 键盘布局 */}
            {renderKeyboard()}

            {/* 手指提示 */}
            {showFingerGuide && raceState === 'racing' && (
              <View className="w-full flex justify-center mt-2">
                <Text className="block text-sm text-gray-500">
                  用 {getFingerName(keyFingerMap[targetKey])} 按下
                </Text>
              </View>
            )}
          </>
        )}

        {/* 比赛结束 */}
        {raceState === 'finished' && (
          <View className="flex flex-col items-center justify-center" style={{ height: '70%' }}>
            <Text className="block text-4xl mb-2">🏆</Text>
            <Text className="block text-2xl font-bold text-gray-700 mb-1">比赛结束！</Text>
            <Text className="block text-3xl font-bold text-orange-500 mb-4">
              正确 {raceCorrectCount} 次
            </Text>
            <Text className="block text-lg text-gray-500 mb-6">
              正确率 {raceAccuracy}%
            </Text>

            {/* 输入昵称 */}
            <View className="w-full max-w-sm px-4 mb-4">
              <View className="bg-white rounded-2xl shadow-md p-4">
                <Text className="block text-sm text-gray-500 mb-2">输入昵称保存成绩</Text>
                <View className="rounded-xl bg-gray-50 px-4 py-3 mb-3">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="输入昵称..."
                    value={playerName}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    onInput={(e: any) => setPlayerName(e.detail?.value || e.target?.value || '')}
                  />
                </View>
                <View className="flex flex-row gap-3">
                  <Button
                    size="lg"
                    className="flex-1 rounded-2xl bg-orange-400 text-white"
                    onClick={saveRaceScore}
                  >
                    <Trophy size={18} color="#fff" className="mr-2" />
                    保存成绩
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1 rounded-2xl"
                    onClick={() => {
                      setRaceState('idle')
                      setRaceCorrectCount(0)
                      setRaceTotalCount(0)
                      setRaceTimeLeft(60)
                    }}
                  >
                    <RefreshCw size={18} color="#666" className="mr-2" />
                    再来一局
                  </Button>
                </View>
              </View>
            </View>

            {/* 排行榜按钮 */}
            <Button
              size="lg"
              variant="ghost"
              className="rounded-2xl"
              onClick={fetchRankings}
            >
              <Trophy size={20} color="#FF9500" className="mr-2" />
              查看排行榜
            </Button>
          </View>
        )}

        {/* 排行榜弹窗 */}
        {showRankings && (
          <View
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2000,
            }}
          >
            <Card className="bg-white rounded-2xl shadow-xl w-11/12 max-w-md max-h-3/4 overflow-hidden">
              <CardContent className="p-4">
                <View className="flex flex-row items-center justify-between mb-4">
                  <Text className="block text-xl font-bold text-gray-700">🏆 排行榜</Text>
                  <Button variant="ghost" size="sm" className="rounded-xl" onClick={() => setShowRankings(false)}>
                    <X size={20} color="#666" />
                  </Button>
                </View>
                <View className="overflow-y-auto" style={{ maxHeight: '60vh' }}>
                  {rankings.length === 0 ? (
                    <Text className="block text-gray-400 text-center py-8">暂无成绩记录</Text>
                  ) : (
                    rankings.map((item, index) => (
                      <View
                        key={item.id}
                        className="flex flex-row items-center py-3 border-b border-gray-100"
                      >
                        <Text className="block text-2xl font-bold w-12 text-center">
                          {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                        </Text>
                        <View className="flex-1">
                          <Text className="block text-base font-semibold text-gray-700">{item.playerName}</Text>
                          <Text className="block text-xs text-gray-400">{item.createdAt}</Text>
                        </View>
                        <Text className="block text-lg font-bold text-orange-500">{item.score}分</Text>
                      </View>
                    ))
                  )}
                </View>
              </CardContent>
            </Card>
          </View>
        )}

        {/* 开始按钮 */}
        {raceState === 'idle' && (
          <View className="flex flex-row gap-4 justify-center mt-4">
            <Button
              size="lg"
              className="rounded-2xl bg-orange-400 text-white text-xl px-12 py-6"
              onClick={startRaceCountdown}
            >
              <Play size={24} color="#FFFFFF" className="mr-2" />
              开始比赛
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-2xl"
              onClick={fetchRankings}
            >
              <Trophy size={24} color="#FF9500" className="mr-2" />
              查看排名
            </Button>
          </View>
        )}
      </View>
    )}
  </View>
)
}

export default KeyboardPracticePage
