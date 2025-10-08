//DOMContentLoaded=>HTMLが読めた時点で処理開始
document.addEventListener('DOMContentLoaded',() =>{
    //HTMLの要素を取得
    const welcomeMessage = document.getElementById('welcome-message');
    const logoutButton = document.getElementById('logout-button');
    const addButton = document.getElementById('add-button');
    const todoInput = document.getElementById('todo-input');
    const todoList = document.getElementById('todo-list');



    //サーバーから既存のタスク取得  GET
    async function fetchAndDisplyTasks(){
        try{
            const response = await fetch('/api/tasks');
            if(!response.ok){
                throw new Error('タスクの取得に失敗しました');
            }
            //server.js参照、getで帰ってくるのはjson型のタスクリスト(string)
            const tasks = await response.json();

            //リストを一度空にする
            todoList.innerHTML = '';

            //取得したタスクをリストに追加
            tasks.forEach(task => {
                const listItem = document.createElement('li');
                listItem.textContent = task.title;
                listItem.dataset.id = task.id; //data属性にIDを保存
                todoList.appendChild(listItem);
            });
        } catch(error){
            console.error(error);
        }
    }

    //新しいタスクをサーバーに追加する(データを追加) POST
    async function addTask() {
        const taskText = todoInput.value.trim();
        if (taskText === '') return;
        
        try{
            const response = await fetch('/api/tasks',{
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title: taskText }),
            });

            if(!response.ok){
                throw new Error('タスクの追加に失敗しました');
            }

            //追加したらリスを再読み込み
            fetchAndDisplyTasks();

            //入力欄を空にする
            todoInput.value = '';
        } catch(error){
            console.error(error);
        }
    }

    //ログアウト処理
    logoutButton.addEventListener('click',async()=>{
        await fetch('/api/logout',{method: 'POST'});
        window.location.href = '/logout.html';
    });

    //イベントリスナー
    //追加ボタンがクリックされた時
    addButton.addEventListener('click',addTask)
    todoInput.addEventListener('keypress', (e) => {
        if(e.key === 'Enter'){
            addTask();
        }
    });

    //init
    fetchAndDisplyTasks();
});

