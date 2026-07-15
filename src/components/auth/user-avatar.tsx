import { View, Image } from '@tarojs/components';
import { User } from 'lucide-react-taro';

interface Props {
  avatarUrl?: string;
  size?: number;
}

export const UserAvatar = ({ avatarUrl, size = 40 }: Props) => {
  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
        }}
      />
    );
  }
  return <User size={size} color="#FF9500" />;
};
