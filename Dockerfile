# 1.Node.jsイメージを指定
FROM node:18-alpine

# 2.コンテナ内での作業ディレクトリを作成
WORKDIR /app

# 3.package.jsonとpackage-lock.jsonをコピー
COPY package*.json ./

# 4. 依存パッケージをインストール
RUN npm install

# 5.プロジェクトの全てのファイルをコピー
COPY . .

# 6.アプリケーションが使用するポートを公開
EXPOSE 3000

CMD ["node","server.js"]

