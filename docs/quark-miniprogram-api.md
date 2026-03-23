# 夸克小程序 API 完整文档

> 抓取日期: 2026-03-22
> 来源: https://open.quark.cn/api/

---

## 一、设备 (Device)

### qk.getSystemInfo

获取小程序容器系统设备信息（异步接口）。

常用场景：
- 系统平台获取，用于平台判断适配
- SDKVersion 获取，用于版本判断
- safeArea 获取，用于异形屏场景兼容

```js
qk.getSystemInfo({
  success(res) {
    /*
      {
        pixelRatio: 3,              // 设备像素比
        screenWidth: 1280,          // 屏幕宽度，单位逻辑像素
        screenHeight: 2280,         // 屏幕高度，单位逻辑像素
        windowWidth: 1280,          // 可使用窗口宽度，单位逻辑像素
        windowHeight: 2280,         // 可使用窗口高度，单位逻辑像素
        brand: "uc",                // 渠道信息
        model: "xiaomi|iPhone",     // 设备信息
        version: "12.5.6",          // 夸克端版本
        system: "9.0",              // 系统版本
        platform: "android|iOS",    // 系统平台
        SDKVersion: "1.0.0",        // 小程序平台版本
        safeArea: {                 // 屏幕安全区域信息
          left: 0,
          top: 0,
          right: 1280,
          bottom: 2280,
          width: 1280,
          height: 2280
        },
        env: 'prod'                 // 'test' = 开发者包, 'prod' 或空 = 线上包
      }
    */
    console.log(res);
  },
  fail(err) {
    console.error(err);
  },
});
```

**注意事项：**
- `env`: 用于获取开发者包环境。`test` 环境走审核服验证，非 `test` 走线上服验证。提审时记得备注清楚。
- 异形屏适配：按 `safeArea` 四角坐标处理，不能单处理刘海屏高度。

### qk.getSystemInfoSync

同步接口，返回数据结构同上。

```js
// NOTICE: 同步接口，res 是 string
let systemInfo = qk.getSystemInfoSync();
if (typeof systemInfo === 'string') {
  try {
    systemInfo = JSON.parse(systemInfo);
  } catch (e) {}
}
console.log(systemInfo);
```

### qk.onLaunch

获取渠道 entry 参数。SDKVersion >= 1.0.3。

**注意：** 只会在首次打开小程序时调用一次。

```js
qk.onLaunch((res) => {
  /*
   * {
   *   entry: "2floor",                     // 来源渠道
   *   state: "init_start",                 // 冷启动 vs 热启动
   *   query: "key1=value1&key2=value2"     // query 不存在则没有
   * }
   */
  if (typeof res === 'string') {
    try { res = JSON.parse(res); } catch (e) {
      res = { query: '', entry: 'unkown' };
    }
  }
  const entry = res.entry || '';
});
```

### qk.getLaunchOptionsSync

同步获取 launchOptions，可在任意时机调用。SDKVersion >= 1.0.3。

```js
let launchOptions = qk.getLaunchOptionsSync();
if (typeof launchOptions === 'string') {
  try { launchOptions = JSON.parse(launchOptions); } catch (e) {
    launchOptions = { query: '', entry: 'unkown' };
  }
}
/*
 * {
 *   entry: "2floor",
 *   state: "init_start",
 *   query: "key1=val1&key2=val2",
 * }
 */
```

### qk.clipboard.set

写入剪贴板数据。

```js
qk.clipboard.set({
  data: 'my content',
  success: (res) => console.log(res),
  fail: (err) => console.log(err),
});
```

### qk.clipboard.get

读取剪贴板数据。

```js
qk.clipboard.get({
  success: (res) => console.log(res.data), // {data:'my content'}
  fail: (err) => console.log(err),
});
```

### qk.exit

退出小程序。

```js
qk.exit();
```

---

## 二、登录 (Login)

### qk.login

获取临时登录凭证 code，用于换取 openid 和 session_key。

```js
qk.login({
  success: function (res) {
    console.log('登录成功', res.code);
    // { code: '' }  // 有效期五分钟
  },
  fail: function (res) {
    // { errCode: 300001, ext: "user cancel login qk." }
    console.log('登录失败', res);
  },
});
```

### code2Session

服务端接口，用 code 换取 open_id 和 session_key。

- **请求地址：** `POST https://api-mini-program.quark.cn/api/auth/code2session`
- **Content-Type：** `application/x-www-form-urlencoded`

**请求参数：**

| 属性 | 必填 | 描述 |
|------|------|------|
| request_id | 是 | 请求标识，推荐 UUID 或精确到毫秒的时间戳 |
| code | 是 | qk.login 获得的临时凭证 |
| app_id | 是 | 公司唯一标识 |
| client_id | 是 | 小程序唯一标识 |
| timestamp | 是 | 时间戳 |
| sign | 是 | 请求签名 |

**签名算法：**
1. 将参数 key=value 拼接，按 key 升序排序后用 `&` 连接得到 `param_str`
2. `sign = MD5(client_id + client_key + request_id + param_str)`

```java
public static String authSign(String clientId, String clientKey, String requestId, Map<String, String> params) {
    Map<String, String> sortedParams = new TreeMap<>(params);
    List<String> kvPairList = getKVList(sortedParams);
    StringBuilder sourceText = new StringBuilder();
    sourceText.append(clientId).append(clientKey).append(requestId).append(StringUtils.join(kvPairList, "&"));
    return DigestUtils.md5(sourceText.toString());
}
```

**返回值：**

```json
// 成功
{ "data": { "open_id": "ABCDEFG123", "session_key": "xxxxxx" } }

// 失败
{ "error": { "code": 500100, "msg": "xxxxxx" } }
```

### qk.checkSession

检查授权登录态有效期。

```js
qk.checkSession({
  success: function (res) {
    // 走 success 即 session 有效
    console.log(res);
  },
  fail: function (res) {
    // { errCode: 400002, ext: "checkSession need login quark first, st is empty." }
    console.error(res);
  },
});
```

### qk.getUserInfo

获取用户账号数据（需先登录并获得用户授权）。

```js
qk.getUserInfo({
  success: function (data) {
    // { nickname: '', avatar_url: '' }
    console.log(data);
  },
  fail: function (data) {
    // { errCode: 400002, ext: "Invalid ST, ..." }
    console.error(data);
  },
});
```

### qk.isLogin

判断当前用户是否已登录。

```js
qk.isLogin({
  success: function (data) {
    // { isLogin: 'true' }
  },
  fail: function (data) {
    // { isLogin: false }
  },
});
```

### qk.getGuestInfo

获取游客信息。不管是否登录夸克都可调用。

```js
qk.getGuestInfo({
  success: function (data) {
    // { nickname: '', avatar_url: '', guestid: '' }
  },
  fail: function (data) {
    console.error(data);
  },
});
```

---

## 三、权限 (Permission)

### qk.getSetting

获取用户当前授权状态。

```js
qk.getSetting({
  success: function(data) {
    // { userInfo: true }
  },
  fail: function(data) {
    console.error(data);
  },
});
```

### qk.authorize

申请权限。

```js
qk.authorize({
  scope: 'userInfo',
  success: function(data) {
    // { userInfo: true }
  },
  fail: function(data) {
    console.error(data);
  },
});
```

---

## 四、组件 (UI Components)

### qk.showModal

显示模态对话框。

| 参数 | 描述 | 必填 | 默认值 |
|------|------|------|--------|
| title | 标题 | 否 | |
| content | 正文内容 | 是 | |
| showCancel | 是否显示取消按钮 | 否 | true |
| cancelText | 取消按钮文字 | 否 | 取消 |
| cancelColor | 取消按钮文字颜色 | 否 | #555555 |
| confirmText | 确认按钮文字 | 否 | 确定 |
| confirmColor | 确认按钮文字颜色 | 否 | #FFFFFF |
| confirmBgColorLight | 确认按钮背景浅色（渐变色） | 否 | #4EC7FF |
| confirmBgColorDark | 确认按钮背景深色（渐变色） | 否 | #2696FF |
| canBgCancel | 是否允许点击背景取消 | 否 | false |
| success | 回调函数 | 否 | |
| fail | 失败回调 | 否 | |
| complete | 统一回调 | 否 | |

```js
qk.showModal({
  title: '登录失败',
  content: '是否重新登录？',
  cancelText: '退出小程序',
  success: (data) => {
    if (data.confirm) console.log('点击了确定');
    else if (data.cancel) console.log('点击了取消');
  },
  fail: (err) => console.log('模态对话框显示失败: ', err),
});
```

### qk.showToast

弹出 toast 提示框。

| 参数 | 描述 | 必填 | 默认值 |
|------|------|------|--------|
| content | 正文内容 | 是 | |
| duration | 消失时间（毫秒） | 否 | 2000 |
| mask | 是否显示蒙层 | 否 | false |
| success | 回调 | 否 | |
| fail | 失败回调 | 否 | |
| complete | 统一回调 | 否 | |

```js
qk.showToast({
  content: '标题',
  success: () => console.log('提示框显示成功'),
  fail: () => console.log('提示框显示失败'),
});
```

---

## 五、调试 (Debug)

### console

向 vConsole 调试面板打印日志。全局对象，直接访问。

方法：`console.debug()`, `console.log()`, `console.info()`, `console.warn()`, `console.error()`

### qk.setEnableDebug

设置是否打开调试面板开关。开发包默认打开，正式包也可生效。

> **注意：** 目前仅支持 Android，iOS 暂不支持。

| 属性 | 类型 | 必填 | 描述 |
|------|------|------|------|
| opts.enableDebug | boolean | 是 | 是否打开调试面板 |
| opts.success | function | 否 | 成功回调 |
| opts.fail | function | 否 | 失败回调 |
| opts.complete | function | 否 | 统一回调 |

```js
qk.setEnableDebug({
  enableDebug: true,
  complete: function (data) {
    console.log('qk.setEnableDebug openDebug.');
  },
});
```

---

## 六、统计 (Stats)

### qk.stat.setBaseParams

端版本 7.9.2 开始支持。设置公共统计参数，一次运行周期内有效。

```js
qk.stat.setBaseParams({
  data: {
    myParam1: 'myValue1',
    myParam2: 'myValue2'
  }
});
```

---

## 七、主题 (Theme)

### qk.theme.setWindowStyle

端版本 7.9.2 开始支持。设置小程序容器样式，适应深/浅背景。

| 属性 | 类型 | 说明 |
|------|------|------|
| navigationBarTextStyle | string | 状态栏颜色，支持 white/black |
| navigationMenuTextStyle | string | 右上角菜单样式，支持 white/black |

```js
qk.theme.setWindowStyle({
  navigationBarTextStyle: 'white',
  navigationMenuTextStyle: 'white'
});
```

---

## 八、分享 (Share)

> 端 7.9.5 版本可用（建设中）

### qk.shareFiles

调起系统分享面板，分享一个或多个文件。

| 参数 | 类型 | 属性 | 说明 |
|------|------|------|------|
| files | File[] | filePath: string | 文件路径 |
| | | mimeType?: string | 文件 mimeType |

```js
await qk.shareFiles({
  files: [
    { filePath: 'xxx', mimeType: 'application/pdf' },
  ],
});
```

---

## 九、媒体 (Media)

> 端 7.9.5 版本可用（建设中）

### qk.requestRecordAudioPermission

请求录音权限。无权限则引导授权，已有则不做任何操作。

```js
await qk.requestRecordAudioPermission();
// 之后可调用录音相关 API
```

### qk.createAudioContext

根据指定的音频输入创建 AudioContext 实例，用于音频播放。

| 参数 | 类型 | 说明 |
|------|------|------|
| inputType | 'ArrayBuffer' \| 'base64' \| 'url' \| 'filePath' | 输入数据类型 |
| inputData | ArrayBuffer \| string | 输入数据 |
| playbackRate | number | 播放倍速 0.5~2 |
| volume | number | 音量 0~1 |

```js
// 从 ArrayBuffer 创建
const audioContext = await qk.createAudioContext({
  inputType: 'ArrayBuffer',
  inputData: arrayBuffer,
});

// 从 base64 创建
const audioContext = await qk.createAudioContext({
  inputType: 'base64',
  inputData: 'xxx',
});

// 从 url 创建
const audioContext = await qk.createAudioContext({
  inputType: 'url',
  inputData: 'https://xxx',
});
```

**AudioContext 只读属性：**

| 属性 | 类型 | 说明 |
|------|------|------|
| paused | boolean | 是否暂停中 |
| duration | number | 时长 (s) |
| currentTime | number | 当前播放位置 (s) |
| playbackRate | number | 当前倍速 |
| volume | number | 当前音量 |

**AudioContext 方法：**

| 方法 | 说明 |
|------|------|
| `play()` | 开始播放，返回 Promise |
| `pause()` | 暂停播放 |
| `seek(time)` | 跳转到指定位置 (s) |
| `stop()` | 停止播放 |
| `setPlaybackRate(rate)` | 设置倍速 0.5~2 |
| `setVolume(volume)` | 设置音量 0~1 |
| `destroy()` | 销毁实例，释放资源 |

**AudioContext 事件：**

| 事件 | 说明 | 回调属性 |
|------|------|----------|
| onLoadedMetadata / offLoadedMetadata | 时长加载完成 | duration: number |
| onPlay / offPlay | 播放状态 | |
| onPause / offPause | 暂停状态 | |
| onStop / offStop | 调用 stop 时 | |
| onWaiting / offWaiting | 数据不足需加载 | |
| onTimeUpdate / offTimeUpdate | 进度更新 | currentTime: number |
| onEnded / offEnded | 播放结束 | |

### qk.chooseMedia

从相机或相册选择图片并裁剪。

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| count? | number | 1 | 最大数量，当前只支持 1 |
| mediaType? | Array | ['image'] | 目前只支持 ['image'] |
| sourceType? | Array | ['camera'] | 支持 ['camera'] 和 ['album'] |
| camera? | string | 'back' | 目前只支持 back |
| enableCrop? | boolean | true | 是否开启裁剪 |

返回值：`{ type: 'image', tempFiles: [{ tempFilePath: string, fileType: 'image' }] }`

```js
const { type, tempFiles } = await qk.chooseMedia({
  count: 1,
  mediaType: ['image'],
  sourceType: ['camera', 'album'],
  camera: 'back',
  enableCrop: true,
});
```

---

## 十、文件 (File)

> 端 7.9.5 版本可用（建设中）

### qk.getFileSystemManager

获取全局唯一文件管理器。

```js
const fileSystemManager = qk.getFileSystemManager();
```

**FileSystemManager.prototype.access** — 检查文件存在性

```js
try {
  await fileSystemManager.access({ filePath: '/xxx' });
  // 文件存在
} catch (err) {
  // 文件不存在
}
```

**FileSystemManager.prototype.readFile** — 读取文件数据

```js
const { data } = await fileSystemManager.readFile({
  filePath: '/xxx',
});
// data: ArrayBuffer
```

### qk.downloadFile

下载文件。

| 参数 | 类型 | 说明 |
|------|------|------|
| url | string | 下载文件 URL |
| filePath? | string | 指定保存路径 |
| success | function | 成功回调 |
| fail | function | 失败回调 |

**SuccessParams：** `{ statusCode: number, tempFilePath?: string, filePath?: string }`
**FailParams：** `{ message: string }`

```js
const downloadTask = await qk.downloadFile({
  url: 'https://xxx',
  success: res => {
    if (res.statusCode === 200) {
      console.log(res.tempFilePath);
    }
  },
  fail: err => { /* 网络异常 */ },
});
```

**DownloadTask.prototype.abort()** — 中断下载
**DownloadTask 事件：** `onProgressUpdate` / `offProgressUpdate` → `{ progress: number }` (0~100)

---

## 十一、运行环境 (Runtime)

> 端 7.9.5 版本可用（建设中）

### qk.env

| 属性 | 类型 | 说明 |
|------|------|------|
| APP_DATA_PATH | string | 本小程序的文件系统目录（类似微信的 wx.env.USER_DATA_PATH） |

### qk.canIUse

检查某个能力在当前环境是否可用。

```js
qk.canIUse(ability) // → boolean

// 示例
if (qk.canIUse('file.chooseMedia:video')) { }
```

---

## 十二、网络 (Network)

> 端 7.9.5 版本可用
> **文档尚未发布，内容待补充。**
> 推测支持 qk.request 或标准 fetch/XMLHttpRequest。
