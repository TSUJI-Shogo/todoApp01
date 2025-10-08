//---使用するパッケージ部分---
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser')
const express = require('express');
const path = require('path');
const mysql = require('mysql2/promise'); //mysql2/promiseをインポート->14行目
const crypto = require('crypto');
const { stringify } = require('querystring');
//---稼働設定部分---
const app = express();
const port = 3000;
const JWT_SECRET = 'this-is-secret-key'; //鍵部分,ちゃんと変更してネ
//---ミドルウェア部分---
// JSON形式に対応
app.use(express.json());
//静的ファイル(HTML,CSS,JS)を配信するための設定
app.use(express.static(path.join(__dirname,'.')));
// Cookie解析
app.use(cookieParser());


//---DB コネクションプール---
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user:  process.env.DB_USER,
    password:   process.env.DB_PASSWORD,
    database:   process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit:    10,
    queueLimit: 0
})


//---APIエンドポイント---

//---ユーザー登録---
app.post('/api/register',async(req,res)=>{
  const { username, password } = req.body;

  if(!username || !password){
    return res.status(400).json({message: 'Username and password are required' });
  }

  try{
    const salt = crypto.randomBytes(16).toString('hex');

    const passhash = crypto.createHash('sha256').update(password+salt).digest('hex');//bcrypt.hash(ハッシュ化したいデータ, salt) --bcrypt使うかも
    
    const [result] = await pool.query(
        'INSERT INTO users (username, passhash, salt) VALUES (?,?,?)',
        [username,passhash,salt]
    );
    res.status(201).json( {message: 'User created successfully', userId: username});
    res.end();
  } catch(error){
    if (error.code === 'ER_DU_ENTRY'){
      return res.status(409).json({ message: 'this user name is can not use', userId: username });
    }
    console.error(error);
    res.status(500).json({message:'Database error during registration' });
    res.end();
  }
});

// --- Utility Functions ---
function hashPassword(password, salt) {
    return crypto.createHash('sha256').update(password + salt).digest('hex');
}

//---認証ミドルウェア---
const authenticateToken = (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, userPayload) => {
    if (err) {
      console.error('JWT Verification Error:', err.message);
      return res.status(403).json({ message: 'Invalid or expired token. Please log in again.' });
    }
    req.user = userPayload;
    next();
  });


};

//---ログイン---
app.post('/api/login',async(req,res)=>{
  const { username, password } = req.body;
  if(!username || !password){
    return res.status(400).json({message: 'Username and password are required' });
  }

  try{
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    const user = rows[0];

    if(!user){
      return res.status(401).json({message: 'Invalid credentials'});
    }
    //入力されたパスワードにソルトを入れたものをハッシュして検証
    const passhash = crypto.createHash('sha256').update(password + user.salt).digest('hex');//bcrypt.hash(ハッシュ化したいデータ, salt) --bcrypt使うかも
    if(passhash !== user.passhash){
      return res.status(401).json({message:user.username});
    }

    //認証成功
    const tokenPayload = {id:user.id, username: user.username};
    //JWTを生成し、クッキーにセットして送信
    const token = jwt.sign(tokenPayload, JWT_SECRET, {expiresIn: '1h'});


    console.log("begin");
    res.cookie('token',token,
      {httpOnly: true, secure: false, path: '/'}); // secure: trueは本番HTTPS環境で
    res.status(200).json({ message: 'Login successful' });
    console.log("end");
    res.end();
  }catch(error){
    console.error(error);
    res.status(500).json({message:'Database error during login'});
  }
  return;
});
//---ログアウト---
app.post('/api/logout',(req,res)=>{
  res.clearCookie('token', {path: '/'}); //JWTがついたクッキーを消してログアウトした状態にする。
  res.status(200).json(req.user);
});


// GET /api/tasks : ログインユーザーのタスクを取得
// authenticateToken ミドルウェアをルートハンドラの直前に追加
app.get('/api/tasks', authenticateToken, async (req, res) => {
    try {
        // この処理に到達した時点で、req.user は必ず存在することが保証される
        const [rows] = await pool.query('SELECT id, title, created_at FROM tasks WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).send('Database error');
    }
});
//POST /api/task :新しいタスクを追加する
app.post('/api/tasks', authenticateToken, async(req,res)=>
{
  console.log(req.stringify)
  try{
    const { title } = req.body;
    if(!title){
      return res.status(400).send('Task title is required');
    }
    const [result] = await pool.query('INSERT INTO tasks (user_id,title) VALUES (?,?)',[req.user.id,title]);
    res.status(201).json({id: result.insertId, title});
  }catch(err){
    console.error(err)
    res.status(500).send('Database error');
  }
});



//サーバーを起動
app.listen(port,() =>{
    console.log(`server is started on ${port}: http://localhost:${port}`)
});


