import type { ApiAuthor, ApiUser, User } from '@/types'

const gradients: Array<[string, string]> = [
  ['#7A7DF3', '#6366F1'],
  ['#EF63A8', '#EC4899'],
  ['#F7AD30', '#F59E0B'],
  ['#34C494', '#10B981'],
  ['#9C74F7', '#8B5CF6'],
  ['#2BC1DA', '#06B6D4'],
  ['#E06C75', '#BE3A45'],
  ['#8FBF4D', '#5A9E2F'],
]

function hashUsername(username: string) {
  let hash = 0
  for (let index = 0; index < username.length; index += 1) {
    hash = (hash * 31 + username.charCodeAt(index)) >>> 0
  }
  return hash
}

export function displayName(username: string) {
  return username
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function userFromApi(user: Pick<ApiUser, 'id' | 'username'> | ApiAuthor): User {
  const [avatarFrom, avatarTo] = gradients[hashUsername(user.username) % gradients.length]
  return {
    id: user.id,
    username: user.username,
    name: displayName(user.username) || user.username,
    avatarFrom,
    avatarTo,
  }
}
