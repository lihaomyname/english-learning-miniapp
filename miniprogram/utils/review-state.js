function deriveReviewState(totalCardCount, reviewCount, reviewedTodayCount) {
  if (totalCardCount <= 0) return 'empty';
  if (reviewCount > 0) return 'pending';
  if (reviewedTodayCount > 0) return 'completed';
  return 'idle';
}

function reviewStateContent(state, reviewCount) {
  const content = {
    empty: {
      title: '还没有学习卡片',
      subtitle: '先记录一句，明天开始复习',
      buttonText: '去记录'
    },
    pending: {
      title: `${reviewCount} 句待复习`,
      subtitle: '趁记忆还新鲜，再巩固一次',
      buttonText: '开始复习'
    },
    completed: {
      title: '真棒',
      subtitle: '今日已完成全部复习',
      buttonText: '查看卡片'
    },
    idle: {
      title: '今日暂无待复习',
      subtitle: '卡片到期后会出现在这里',
      buttonText: '查看卡片'
    }
  };
  return content[state] || content.idle;
}

module.exports = { deriveReviewState, reviewStateContent };
