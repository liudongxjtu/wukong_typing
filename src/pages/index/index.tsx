import { useEffect, useState } from 'react';
import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Keyboard, BookOpen, SpellCheck, User } from 'lucide-react-taro'
import { useUserStore } from '@/stores/user'
import { Network } from '@/network'
import { UserAvatar } from '@/components/auth/user-avatar'

const IndexPage = () => {
  const { user, isLoggedIn, setAuth, loadFromStorage } = useUserStore();
  const [loginAttempted, setLoginAttempted] = useState(false);

  // Silent auto-login on mount (WeChat only)
  useEffect(() => {
    loadFromStorage();
    const isWechat = Taro.getEnv() === Taro.ENV_TYPE.WEAPP;
    if (isWechat && !useUserStore.getState().token && !loginAttempted) {
      setLoginAttempted(true);
      Taro.login()
        .then((res) => {
          return Network.request({
            url: '/api/auth/login',
            method: 'POST',
            data: { code: res.code },
          });
        })
        .then((res) => {
          const { token, user: userData } = (res.data as any).data;
          setAuth(userData, token);
        })
        .catch(() => {
          // Silent fail — user can still use the app anonymously
        });
    }
  }, []);

  // 跳转到键位练习页面
  const goToKeyboardPractice = () => {
    Taro.navigateTo({ url: '/pages/keyboard-practice/index' })
  }

  return (
    <View style={{ width: '100%', minHeight: '100vh', backgroundColor: '#FFF8F0', padding: '60px 40px', position: 'relative' }}>
      {/* 用户信息入口 */}
      <View
        className="flex flex-row items-center justify-end mb-4"
        onClick={() => Taro.navigateTo({ url: '/pages/profile/index' })}
        style={{ cursor: 'pointer' }}
      >
        {isLoggedIn && user ? (
          <View className="flex flex-row items-center gap-2">
            <UserAvatar avatarUrl={user.avatarUrl} size={32} />
            <Text className="block text-sm text-gray-600">
              {user.nickname || '用户'}
            </Text>
          </View>
        ) : (
          <View className="flex flex-row items-center gap-2">
            <User size={28} color="#999" />
            <Text className="block text-sm text-gray-400">点击登录</Text>
          </View>
        )}
      </View>

      {/* 标题 */}
      <View style={{ textAlign: 'center', marginBottom: '60px', width: '100%' }}>
        <Text style={{ fontSize: '36px', fontWeight: 'bold', color: '#4A4A4A', display: 'block', marginBottom: '16px' }}>🐵 悟空打字练习</Text>
        <Text style={{ fontSize: '18px', color: '#8B8B8B', display: 'block' }}>和悟空一起学习打字吧！</Text>
      </View>

      {/* 三个功能入口 */}
      <View style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', maxWidth: '1200px', margin: '0 auto' }}>
        {/* 键位练习 */}
        <View style={{ backgroundColor: 'white', borderRadius: '24px', padding: '40px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', width: '100%' }}>
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '32px', width: '100%' }}>
            <View style={{ flexShrink: 0 }}>
              <Keyboard size={48} color="#FF9500" />
            </View>
            <View style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Text style={{ fontSize: '24px', fontWeight: '600', color: '#4A4A4A', display: 'block' }}>键位练习</Text>
              <Text style={{ fontSize: '16px', color: '#8B8B8B', display: 'block' }}>认识键盘，学习正确的手指分工</Text>
              <Badge className="bg-green-500 text-white mt-2">推荐先学</Badge>
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button 
                size="lg"
                className="bg-orange-400 text-white rounded-2xl px-6"
                onClick={goToKeyboardPractice}
              >
                开始
              </Button>
            </View>
          </View>
        </View>

        {/* 单词练习 */}
        <View style={{ backgroundColor: 'white', borderRadius: '24px', padding: '40px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', width: '100%' }}>
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '32px', width: '100%' }}>
            <View style={{ flexShrink: 0 }}>
              <BookOpen size={48} color="#2196F3" />
            </View>
            <View style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Text style={{ fontSize: '24px', fontWeight: '600', color: '#4A4A4A', display: 'block' }}>单词练习</Text>
              <Text style={{ fontSize: '16px', color: '#8B8B8B', display: 'block' }}>3分钟挑战，200个单词随机练习</Text>
              <Badge className="bg-blue-500 text-white mt-2">3分钟计时</Badge>
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button 
                size="lg"
                className="bg-blue-400 text-white rounded-2xl px-6"
                onClick={() => Taro.navigateTo({ url: '/pages/word-practice/index' })}
              >
                开始
              </Button>
            </View>
          </View>
        </View>

        {/* 拼音练习（占位） */}
        <View style={{ backgroundColor: 'white', borderRadius: '24px', padding: '40px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', opacity: 0.6, width: '100%' }}>
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '32px', width: '100%' }}>
            <View style={{ flexShrink: 0 }}>
              <SpellCheck size={48} color="#8B8B8B" />
            </View>
            <View style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Text style={{ fontSize: '24px', fontWeight: '600', color: '#4A4A4A', display: 'block' }}>拼音练习</Text>
              <Text style={{ fontSize: '16px', color: '#8B8B8B', display: 'block' }}>练习中文拼音的输入</Text>
              <Badge className="bg-gray-400 text-white mt-2">开发中</Badge>
            </View>
            <View style={{ flexShrink: 0 }}>
              <Button 
                size="lg"
                variant="outline"
                className="rounded-2xl px-6"
                disabled
              >
                暂未开放
              </Button>
            </View>
          </View>
        </View>
      </View>

      {/* 版本号 */}
      <Text
        style={{
          position: 'absolute',
          bottom: '20px',
          right: '24px',
          fontSize: '12px',
          color: '#C0C0C0',
          display: 'block',
        }}
      >
        {typeof GIT_COMMIT_HASH !== 'undefined' ? GIT_COMMIT_HASH : 'dev'}
      </Text>
    </View>
  )
}

export default IndexPage