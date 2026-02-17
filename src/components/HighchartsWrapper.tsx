import React, { useMemo } from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

interface HighchartsWrapperProps {
    options: any;
    style?: ViewStyle;
    height?: number;
}

const HighchartsWrapper: React.FC<HighchartsWrapperProps> = ({ options, style, height = 300 }) => {
    const html = useMemo(() => {
        return `
            <!DOCTYPE html>
            <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
                    <style>
                        body { margin: 0; padding: 0; font-family: -apple-system, system-ui; }
                        #container { width: 100%; height: ${height}px; }
                    </style>
                    <script src="https://code.highcharts.com/highcharts.js"></script>
                </head>
                <body>
                    <div id="container"></div>
                    <script>
                        Highcharts.chart('container', ${JSON.stringify(options)});
                    </script>
                </body>
            </html>
        `;
    }, [options, height]);

    return (
        <WebView
            originWhitelist={['*']}
            source={{ html }}
            style={[styles.webview, style]}
            scrollEnabled={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
        />
    );
};

const styles = StyleSheet.create({
    webview: {
        backgroundColor: 'transparent',
        flex: 1,
    }
});

export default HighchartsWrapper;
