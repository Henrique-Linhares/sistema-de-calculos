from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/fornecedor', methods=['POST'])
def fornecedor():
    data = request.get_json()
    preco    = float(data['preco'])
    qualidade = float(data['qualidade'])
    entrega  = float(data['entrega'])

    media = preco * 0.4 + qualidade * 0.35 + entrega * 0.25

    if media >= 8:
        status = 'Excelente'
    elif media >= 6:
        status = 'Bom'
    elif media >= 4:
        status = 'Regular'
    else:
        status = 'Reprovado'

    return jsonify({
        'media': round(media, 2),
        'status': status,
        'detalhes': {
            'preco_pond': round(preco * 0.4, 2),
            'qualidade_pond': round(qualidade * 0.35, 2),
            'entrega_pond': round(entrega * 0.25, 2),
        }
    })

@app.route('/api/financeiro', methods=['POST'])
def financeiro():
    data = request.get_json()
    capital  = float(data['capital'])
    taxa     = float(data['taxa']) / 100  
    periodo  = int(data['periodo'])        

    montante = capital * ((1 + taxa) ** periodo)
    juros    = montante - capital
    taxa_max = 0.08
    viavel   = taxa <= taxa_max

    return jsonify({
        'montante': round(montante, 2),
        'juros': round(juros, 2),
        'viavel': viavel,
        'taxa_informada': round(taxa * 100, 2),
        'taxa_maxima': 8.0,
    })

@app.route('/api/sensor', methods=['POST'])
def sensor():
    data  = request.get_json()
    valor = int(data['valor'])

    if not 0 <= valor <= 255:
        return jsonify({'erro': 'Valor deve estar entre 0 e 255'}), 400

    binario = format(valor, '08b')

    if valor < 85:
        estado = 'Baixa intensidade — motor em velocidade reduzida'
        nivel = 'baixo'
    elif valor < 170:
        estado = 'Intensidade média — operação normal'
        nivel = 'medio'
    else:
        estado = 'Alta intensidade — lâmpada reduzida / motor acelerado'
        nivel = 'alto'

    return jsonify({
        'decimal': valor,
        'binario': binario,
        'hex': hex(valor).upper().replace('X', 'x'),
        'estado': estado,
        'nivel': nivel,
        'percentual': round(valor / 255 * 100, 1),
    })

@app.route('/api/temperatura', methods=['POST'])
def temperatura():
    data   = request.get_json()
    valor  = float(data['valor'])
    origem = data['origem'] 

    if origem == 'C':
        c = valor
    elif origem == 'K':
        c = valor - 273.15
    elif origem == 'F':
        c = (valor - 32) * 5 / 9
    else:
        return jsonify({'erro': 'Escala inválida'}), 400

    celsius    = round(c, 2)
    kelvin     = round(c + 273.15, 2)
    fahrenheit = round(c * 9 / 5 + 32, 2)

    return jsonify({
        'celsius': celsius,
        'kelvin': kelvin,
        'fahrenheit': fahrenheit,
    })

@app.route('/api/resistencia', methods=['POST'])
def resistencia():
    data     = request.get_json()
    valores  = [float(r) for r in data['resistencias'] if r != '']
    tipo     = data['tipo']  

    if not valores:
        return jsonify({'erro': 'Informe ao menos uma resistência'}), 400

    if tipo == 'serie':
        req = sum(valores)
    else:
        req = 1 / sum(1 / r for r in valores if r != 0)

    return jsonify({
        'equivalente': round(req, 4),
        'tipo': tipo,
        'quantidade': len(valores),
        'valores': valores,
    })


if __name__ == '__main__':
    app.run(debug=True)
