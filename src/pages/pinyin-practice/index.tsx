import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Construction } from 'lucide-react-taro'

const PinyinPracticePage = () => {
  // 返回主页
  const goBack = () => {
    Taro.navigateBack()
  }

  return (
    <View className="w-full min-h-screen bg-orange-50 flex flex-col items-center justify-center p-8">
      <Card className="bg-white rounded-3xl shadow-md max-w-md">
        <CardContent className="p-12 flex flex-col items-center gap-6">
          <Construction size={80} color="#8B8B8B" />
          <Text className="block text-2xl font-bold text-gray-700">拼音练习</Text>
          <Text className="block text-lg text-gray-500 text-center">
            这个功能正在开发中{'\n'}敬请期待！
          </Text>
          <Button 
            size="lg"
            className="bg-orange-400 text-white rounded-2xl"
            onClick={goBack}
          >
            <View className="flex flex-row items-center gap-2">
              <ArrowLeft size={20} color="#ffffff" />
              <Text className="text-white">返回主页</Text>
            </View>
          </Button>
        </CardContent>
      </Card>
    </View>
  )
}

export default PinyinPracticePage