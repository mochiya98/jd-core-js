import path from "node:path";
import { fileURLToPath } from "node:url";

import rspack from "@rspack/core";

const directory = path.dirname(fileURLToPath(import.meta.url));
const production = process.env.NODE_ENV === "production";

export default {
  mode: production ? "production" : "development",
  context: directory,
  entry: "./src/main.tsx",
  devtool: production ? "source-map" : "cheap-module-source-map",
  output: {
    path: path.join(directory, "dist"),
    filename: "assets/[name].[contenthash:8].js",
    chunkFilename: "assets/[name].[contenthash:8].js",
    publicPath: "auto",
    clean: true,
  },
  resolve: {
    extensions: [".tsx", ".ts", ".jsx", ".js"],
    extensionAlias: {
      ".js": [".ts", ".tsx", ".js"],
    },
  },
  experiments: {
    css: true,
  },
  module: {
    rules: [
      {
        test: /\.[jt]sx?$/u,
        exclude: /node_modules/u,
        use: [
          {
            loader: "builtin:swc-loader",
            options: {
              jsc: {
                parser: {
                  syntax: "typescript",
                  tsx: true,
                },
                transform: {
                  react: {
                    runtime: "automatic",
                    importSource: "preact",
                    development: !production,
                    refresh: false,
                  },
                },
              },
            },
          },
        ],
      },
      {
        test: /\.module\.css$/u,
        type: "css/module",
        parser: {
          namedExports: false,
        },
        generator: {
          localIdentName: production
            ? "[hash:base64:7]"
            : "[name]__[local]__[hash:base64:5]",
        },
      },
      {
        test: /\.css$/u,
        exclude: /\.module\.css$/u,
        type: "css",
      },
    ],
  },
  plugins: [
    new rspack.HtmlRspackPlugin({
      template: "./src/index.html",
      title: "jd-core-js playground",
      favicon:"./src/jd.svg",
    }),
    new rspack.CopyRspackPlugin({
      patterns: [
        {
          from: path.resolve(import.meta.dirname, 'public'),
        },
      ],
    }),
  ],
  performance: {
    hints: false,
  },
  devServer: {
    static: false,
    historyApiFallback: false,
  },
};
