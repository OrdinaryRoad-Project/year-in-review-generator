function workStyleText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// A mnemonic for four measured properties of this report's conversations.
function workStyle(data) {
  const { axes: facts } = travelProfile(data);
  const { code, tied } = classifyWorkStyle(data);
  if (!code) {
    return {
      code: '',
      title: workStyleText('年度数据', 'Your year'),
      summary:
        (data.yearDays?.length ?? 0) < 4
          ? workStyleText(
              '活跃日不足 4 天，先看看这段时间留下的记录。',
              'Fewer than four active days. Here are your recorded stats.',
            )
          : tied
            ? workStyleText(
                '日间和夜间的消息一样多，这次就让两个时段平分秋色。',
                'An even split between day and night.',
              )
            : workStyleText(
                '有些记录还不完整，先从有数据的地方开始回顾。',
                'Some data is missing. Explore the records available.',
              ),
      axes: facts.map((fact) => ({ ...fact, side: null })),
    };
  }

  const axes = [];
  function add(letters, label, values, rule) {
    const side = letters.indexOf(code[axes.length]);
    axes.push({ label, side, value: values[side], detail: facts[axes.length].detail + rule });
  }
  add(
    'DN',
    workStyleText('出没时段', 'Timing'),
    [workStyleText('日间', 'Day'), workStyleText('夜间', 'Night')],
    workStyleText('按消息过半的时段划分。', 'Whichever period has over half your messages.'),
  );
  add(
    'RP',
    workStyleText('消息节奏', 'Pace'),
    [workStyleText('分散', 'Steady'), workStyleText('集中', 'Bursts')],
    workStyleText(
      '取前四分之一的活跃日，消息过半算集中。',
      'Bursts means over half your messages fell on your busiest quarter of active days.',
    ),
  );
  add(
    'SL',
    workStyleText('会话长度', 'Chat length'),
    [workStyleText('短聊', 'Short'), workStyleText('长谈', 'Long')],
    workStyleText('平均每个会话达到 6 条算长谈。', 'Long chats average at least six messages.'),
  );
  add(
    'FM',
    workStyleText('工具声道', 'Tools'),
    [workStyleText('单来源', 'Single'), workStyleText('多来源', 'Multiple')],
    workStyleText('2 个及以上算多来源。', 'Multiple means at least two sources.'),
  );

  const names = {
    DRSF: [
      workStyleText('晴昼报时员', 'Day keeper'),
      workStyleText(
        '短短的会话，散落在日历上。白天最容易在这个频道遇见你。',
        'Short chats across the calendar, mostly by day on one channel.',
      ),
    ],
    DRSM: [
      workStyleText('海风采编员', 'Sea breeze'),
      workStyleText(
        '白天的消息多，平均聊得短。几条声道，像海风捎来的简讯。',
        'Short daytime chats across several channels, like notes on the breeze.',
      ),
    ],
    DRLF: [
      workStyleText('日光连载者', 'Daylight serial'),
      workStyleText(
        '白天的消息居多，一段段长谈在同一个频道里连载。',
        'Long daytime chats on a single channel read like a serial.',
      ),
    ],
    DRLM: [
      workStyleText('群岛领航员', 'Island pilot'),
      workStyleText(
        '白天更热闹。几个频道里留下的长谈，像散在海面的岛屿。',
        'Long daytime chats across channels dot the calendar like islands.',
      ),
    ],
    DPSF: [
      workStyleText('晴空电报员', 'Sunlit courier'),
      workStyleText(
        '白天消息多，单次会话短。最忙的日子收下了过半电报。',
        'Short daytime chats. Your busiest days carried over half the traffic.',
      ),
    ],
    DPSM: [
      workStyleText('逐浪调音师', 'Wave tuner'),
      workStyleText(
        '白天更热闹。几条声道里的短聊，在日历上汇成几道浪峰。',
        'Short daytime chats on several channels came in waves.',
      ),
    ],
    DPLF: [
      workStyleText('正午造船师', 'Noon shipwright'),
      workStyleText(
        '你在白天写下的消息更多。最忙的那些天，收下了全年过半的对话消息。',
        'Daylight dominated. Your busiest days held over half your messages.',
      ),
    ],
    DPLM: [
      workStyleText('向阳船队长', 'Fleet captain'),
      workStyleText(
        '白天的消息多，平均聊得长。几个频道的消息在日历上汇成潮峰。',
        'Long daytime chats came in waves across several channels.',
      ),
    ],
    NRSF: [
      workStyleText('月光报时员', 'Moon keeper'),
      workStyleText(
        '一个频道，短短的会话。夜间的消息更多，日历上散着点点灯火。',
        'Short nighttime chats on one channel dotted your calendar with light.',
      ),
    ],
    NRSM: [
      workStyleText('星图采集者', 'Star mapper'),
      workStyleText(
        '几个声道，简短的会话。更多消息落在夜里，像星光散在日历上。',
        'Brief nighttime chats across several channels scattered like stars.',
      ),
    ],
    NRLF: [
      workStyleText('灯塔守夜人', 'Beacon keeper'),
      workStyleText(
        '夜间的消息多，平均聊得长。日历上散开的光，来自同一座灯塔。',
        'Long chats at night. One channel lit your calendar like a lighthouse.',
      ),
    ],
    NRLM: [
      workStyleText('星海领航员', 'Star pilot'),
      workStyleText(
        '夜间更热闹。几个频道里留下的长谈，像几条穿过星海的航线。',
        'Long nighttime chats on several channels traced paths through the stars.',
      ),
    ],
    NPSF: [
      workStyleText('暗夜发报员', 'Night courier'),
      workStyleText(
        '一个频道，平均聊得短。夜间消息过半，少数几天收下了大半电报。',
        'Short nighttime chats on one channel. Most messages came on a few days.',
      ),
    ],
    NPSM: [
      workStyleText('星夜调音师', 'Star tuner'),
      workStyleText(
        '夜里更热闹。几个频道里的短聊，在少数几天汇成浪潮。',
        'Brief nighttime chats on several channels came in waves on a few days.',
      ),
    ],
    NPLF: [
      workStyleText('月潮测绘师', 'Tide mapper'),
      workStyleText(
        '夜间消息多，平均聊得长。同一个频道的潮峰，在日历上清晰可见。',
        'Long nighttime chats on one channel left clear peaks on your calendar.',
      ),
    ],
    NPLM: [
      workStyleText('深海指挥家', 'Sea conductor'),
      workStyleText(
        '夜间消息多，平均聊得长。几个声道合奏，少数几天占去大半篇幅。',
        'Long nighttime chats on several channels filled a few busy days.',
      ),
    ],
  };
  const [title, summary] = names[code];
  return { code, title, summary, axes };
}
