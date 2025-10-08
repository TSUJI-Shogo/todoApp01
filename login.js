document.addEventListener('DOMContentLoaded',()=>{
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const loginButton = document.getElementById('login-button');
    const registerButton = document.getElementById('register-button');
    const messageArea = document.getElementById('message-area');

    // メッセージを表示するヘルパー関数
    const showMessage = (text, isError = false)=>{
        messageArea.textContent= text;
        messageArea.style.color = isError ? 'red' : 'green';
    };
    
    //ログイン処理
    loginButton.addEventListener('click',async () =>{
        const username = usernameInput.value;
        const password = passwordInput.value;

        try{
            const response = await fetch('/api/login',{//ログインapiをserverから呼び出し
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const result = await response.json();
            if(response.ok){
                alert('ログイン成功！リダイレクトします...',false);
                window.location.href = '/index.html';
            }else{
                alert("arrived-1B");
                showMessage(result.message,true);
            }
        }catch(error){
            alert(error);
            showMessage('エラーが発生しました',true);
        }
    });
    //新規登録
    registerButton.addEventListener('click', async () => {
        const username = usernameInput.value;
        const password = passwordInput.value;

        try {
            const response = await fetch('/api/register', {//登録APIを呼び出し
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const result = await response.json();

            if (response.ok) {
                alert(result.message); 
            } else {
                alert("arrived-2B");
                showMessage(result.message, true);
            }
        } catch (error) {
            showMessage('通信エラーが発生しました。', true);
        }
    });
});
