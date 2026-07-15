import { useState } from 'react';
import { View, Text, Button as TaroButton } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowLeft, LogOut } from 'lucide-react-taro';
import { useUserStore } from '@/stores/user';
import { Network } from '@/network';
import { UserAvatar } from '@/components/auth/user-avatar';

const ProfilePage = () => {
  const { user, isLoggedIn, token, setAuth, updateProfile, logout } =
    useUserStore();
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  const isWechat = Taro.getEnv() === Taro.ENV_TYPE.WEAPP;

  // WeChat login
  const handleWechatLogin = async () => {
    if (!isWechat) return;
    setLoggingIn(true);
    try {
      const loginRes = await Taro.login();
      const res = await Network.request({
        url: '/api/auth/login',
        method: 'POST',
        data: { code: loginRes.code },
      });
      const { token: newToken, user: userData } = (res.data as any).data;
      setAuth(userData, newToken);
      setNickname(userData.nickname || '');
      setAvatarUrl(userData.avatarUrl || '');
      Taro.showToast({ title: '登录成功', icon: 'success' });
    } catch (err: any) {
      console.error('Login failed:', err);
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' });
    } finally {
      setLoggingIn(false);
    }
  };

  // Choose avatar (WeChat native)
  const handleChooseAvatar = (e: any) => {
    const url = e.detail?.avatarUrl;
    if (url) setAvatarUrl(url);
  };

  // Save profile
  const handleSaveProfile = async () => {
    if (!nickname.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'none' });
      return;
    }
    setSaving(true);
    try {
      await Network.request({
        url: '/api/auth/profile',
        method: 'POST',
        data: { nickname: nickname.trim(), avatarUrl },
      });
      updateProfile(nickname.trim(), avatarUrl);
      Taro.showToast({ title: '保存成功', icon: 'success' });
    } catch (err) {
      console.error('Save profile failed:', err);
      Taro.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    setNickname('');
    setAvatarUrl('');
    Taro.showToast({ title: '已退出登录', icon: 'none' });
  };

  return (
    <View
      style={{
        width: '100%',
        minHeight: '100vh',
        backgroundColor: '#FFF8F0',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top bar */}
      <View className="flex flex-row items-center px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-xl"
          onClick={() => Taro.navigateBack()}
        >
          <ArrowLeft size={20} color="#666" />
        </Button>
        <Text className="block text-lg font-bold text-gray-700 ml-2">
          个人中心
        </Text>
      </View>

      <View className="flex flex-col items-center px-4 py-8">
        {/* Avatar */}
        <View className="mb-4">
          {isWechat && !isLoggedIn ? (
            <TaroButton
              openType="chooseAvatar"
              onChooseAvatar={handleChooseAvatar}
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                padding: 0,
                border: 'none',
                backgroundColor: '#eee',
              }}
            >
              <UserAvatar avatarUrl={avatarUrl} size={80} />
            </TaroButton>
          ) : (
            <UserAvatar avatarUrl={avatarUrl || user?.avatarUrl} size={80} />
          )}
        </View>

        {/* Login / Profile card */}
        <Card className="bg-white rounded-2xl shadow-md w-full max-w-sm">
          <CardContent className="p-4">
            {isLoggedIn ? (
              /* Logged in: edit profile */
              <View className="flex flex-col gap-3">
                <Text className="block text-sm text-gray-500">
                  已登录 · ID: {user?.id}
                </Text>

                <View>
                  <Text className="block text-sm text-gray-500 mb-1">
                    昵称
                  </Text>
                  <View className="rounded-xl bg-gray-50 px-4 py-3">
                    <Input
                      className="w-full bg-transparent"
                      placeholder="输入昵称"
                      value={nickname}
                      onInput={(e: any) =>
                        setNickname(e.detail?.value || e.target?.value || '')
                      }
                    />
                  </View>
                </View>

                <View className="flex flex-row gap-3">
                  <Button
                    className="flex-1 rounded-2xl bg-orange-400 text-white"
                    onClick={handleSaveProfile}
                    loading={saving}
                    disabled={saving}
                  >
                    保存
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-2xl"
                    onClick={handleLogout}
                  >
                    <LogOut size={16} color="#666" className="mr-1" />
                    退出
                  </Button>
                </View>
              </View>
            ) : (
              /* Not logged in: login button */
              <View className="flex flex-col items-center gap-3">
                <Text className="block text-sm text-gray-500">
                  {isWechat
                    ? '使用微信账号登录，同步成绩到云端'
                    : '当前环境不支持微信登录'}
                </Text>
                {isWechat && (
                  <Button
                    className="rounded-2xl bg-green-500 text-white px-8"
                    onClick={handleWechatLogin}
                    loading={loggingIn}
                    disabled={loggingIn}
                  >
                    微信一键登录
                  </Button>
                )}
                {!isWechat && (
                  <View className="rounded-xl bg-gray-50 px-4 py-3 w-full">
                    <Input
                      className="w-full bg-transparent"
                      placeholder="输入昵称（H5模式）"
                      value={nickname}
                      onInput={(e: any) =>
                        setNickname(e.detail?.value || e.target?.value || '')
                      }
                    />
                  </View>
                )}
              </View>
            )}
          </CardContent>
        </Card>
      </View>
    </View>
  );
};

export default ProfilePage;
