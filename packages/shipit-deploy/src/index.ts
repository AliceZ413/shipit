import deploy from './tasks/deploy'
import rollback from './tasks/rollback'
import pending from './tasks/pending'
import { DeployShipit } from './types'

function shipitDeploy(shipit: DeployShipit) {
  deploy(shipit)
  rollback(shipit)
  pending(shipit)
}

export = shipitDeploy
