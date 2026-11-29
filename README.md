# ComfyUI Image Comparison Slider

Compara duas imagens em um slider interativo dentro do próprio node. A saída é apenas de visualização.

## Uso

Conecte as imagens às entradas `image_a` e `image_b` e execute o workflow. Arraste a linha sobre a imagem ou use o controle deslizante abaixo da prévia. Clique em **Tela cheia** para expandir o comparador; pressione Esc ou clique em **Sair da tela cheia** para retornar ao node.

O node exibe o primeiro quadro de cada batch. As duas imagens devem ter o mesmo enquadramento e dimensões semelhantes para que a comparação fique alinhada.

Requer o frontend do ComfyUI com suporte a nodes DOM (`addDOMWidget`). Não usa dependências Python além das já incluídas no ComfyUI.
